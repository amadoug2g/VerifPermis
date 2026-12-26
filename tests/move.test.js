/**
 * move.test.js : the move to the new address. Order of the deployment, the hand-over pages
 * (kept with the retired trainer, no longer published), and the former name gone from
 * everything a visitor reads. What is published now is checked by retire.test.js.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { collect, pack, unpack, importInto, hasImported, PARAM } from '../src/utils/handover.js'
import { NEW_ADDRESS, OLD_ADDRESSES, PAGES_PROJECT } from '../scripts/addresses.mjs'
import { ensureProject } from '../scripts/ensure-pages-project.mjs'
import { renderPages } from '../scripts/pages.mjs'
import { writeHandover } from '../scripts/handover-page.mjs'
import { PRODUCT_NAME } from '../site.config.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (p) => readFileSync(join(root, p), 'utf8')

describe('order of the deployment (ci.yml)', () => {
  const ci = read('.github/workflows/ci.yml')
  const steps = [
    'node scripts/ensure-pages-project.mjs',
    'npm run build:site',
    'working-directory: pages\n',
    `scripts/check-new-address.sh ${NEW_ADDRESS.slice(0, -1)} --official`,
    'npm run build:handover',
    'working-directory: pages-handover',
    'name: Redirect the Worker',
  ]

  it('creates and verifies the project, deploys, checks, and only then touches the old addresses', () => {
    const at = steps.map((s) => ci.indexOf(s))
    expect(at.every((i) => i > 0)).toBe(true)
    expect(at).toEqual([...at].sort((a, b) => a - b))
  })

  it('never goes on after a failure', () => {
    expect(ci.slice(ci.indexOf(steps[0]), ci.indexOf('name: Deploy GitHub Pages'))).not.toMatch(/continue-on-error|always\(\)|failure\(\)|\|\| true/)
  })

  it('refuses to deploy the Worker from a branch', () => {
    const env = { ...process.env, WORKERS_CI_BRANCH: 'claude/x', WRANGLER_COMMAND: 'deploy' }
    expect(() => execFileSync(process.execPath, [join(root, 'scripts/wrangler-build.mjs')], { env, stdio: 'pipe' })).toThrow(/only main deploys/)
  })

  it('deploys to the right projects', () => {
    expect(read('pages/wrangler.toml')).toContain(`name = "${PAGES_PROJECT}"`)
    expect(read('pages-handover/wrangler.toml')).toContain(`name = "${new URL(OLD_ADDRESSES.pages).host.split('.')[0]}"`)
    expect(read('scripts/check-new-address.sh')).toContain(`base=\${1:-${NEW_ADDRESS.slice(0, -1)}}`)
  })

  const cloudflare = (subdomain, { missing = false } = {}) => {
    const calls = []
    const fetch = async (url, init = {}) => {
      calls.push(`${init.method ?? 'GET'} ${url.split('/v4')[1]}`)
      if (url.endsWith('/accounts')) return Response.json({ result: [{ id: 'a' }] })
      if (missing && !init.method) return Response.json({ errors: [] }, { status: 404 })
      return Response.json({ result: { subdomain } })
    }
    return { calls, run: () => ensureProject({ token: 't', fetch, log: () => {} }) }
  }

  it('creates the project only when missing', async () => {
    const there = cloudflare(`${PAGES_PROJECT}.pages.dev`)
    await there.run()
    expect(there.calls.filter((c) => c.startsWith('POST'))).toEqual([])
    const missing = cloudflare(`${PAGES_PROJECT}.pages.dev`, { missing: true })
    await missing.run()
    expect(missing.calls.at(-1)).toBe('POST /accounts/a/pages/projects')
  })

  it('stops on a suffixed address', async () => {
    await expect(cloudflare(`${PAGES_PROJECT}-7x2.pages.dev`, { missing: true }).run()).rejects.toThrow(/name is taken/)
  })
})

function store(init = {}) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size },
    dump: () => Object.fromEntries(m),
  }
}
const json = (s, k) => JSON.parse(s.getItem(k))

/** A learner's browser: n finished scenarios, each with its history and attempt records. */
function session(ts, total = 2) {
  return {
    history: { scenarioId: '01', q1: 1, q2: total > 1 ? 1 : 0, q3: total > 2 ? 1 : 0, total, ts: ts + 1 },
    attempt: { id: `att_${ts}_01`, scenarioId: '01', sessionId: 'ses_1', timestamp: ts, totalScore: total, duration: 1, questions: [] },
  }
}
function play(s, ...times) {
  const stats = JSON.parse(s.getItem('permis_stats') ?? '{"played":0,"totalScore":0,"maxScore":0}')
  const history = JSON.parse(s.getItem('permis_history') ?? '[]')
  const attempts = JSON.parse(s.getItem('permis_attempts') ?? '{"log":[],"version":1}')
  for (const ts of times) {
    const x = session(ts)
    stats.played += 1; stats.totalScore += 2; stats.maxScore += 3
    history.push(x.history); attempts.log.push(x.attempt)
  }
  s.setItem('permis_stats', JSON.stringify(stats))
  s.setItem('permis_history', JSON.stringify(history))
  s.setItem('permis_attempts', JSON.stringify(attempts))
  return s
}
const played = (s) => json(s, 'permis_stats').played
const records = (s) => [json(s, 'permis_history').length, json(s, 'permis_attempts').log.length]

describe('hand-over pages', () => {
  let tmp, worker, pages
  beforeAll(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'move-'))
    worker = join(tmp, 'worker')
    pages = join(tmp, 'pages')
    await writeHandover(worker, { target: NEW_ADDRESS, from: 'worker', home: '/entrainement/', absorb: false }, {
      'index.html': '/entrainement/',
      'trois-points/index.html': '/',
    })
    await writeHandover(pages, { target: NEW_ADDRESS, from: 'pages', home: '/', absorb: true }, {
      'index.html': '/',
      'entrainement/index.html': '/entrainement/',
      'confidentialite.html': '/confidentialite',
      'aide.html': '/aide',
      '404.html': '/',
    })
    await writeFile(join(pages, '_headers'), '/*\n  X-Robots-Tag: noindex\n')
  })
  afterAll(() => rmSync(tmp, { recursive: true, force: true }))

  const page = (dir, file) => readFileSync(join(dir, file), 'utf8')
  const go = (dir, file, href, local = store()) => {
    const script = page(dir, file).match(/<script>([\s\S]*)<\/script>/)[1]
    let sent = null
    const elements = {}
    const element = (id) => (elements[id] ??= { href: '', hidden: true, addEventListener() {} })
    const url = new URL(href)
    runInNewContext(script, {
      URL, TextEncoder, TextDecoder, atob, btoa, localStorage: local,
      document: { getElementById: element },
      location: { host: url.host, pathname: url.pathname, search: url.search, hash: url.hash, replace: (to) => { sent = to } },
    })
    return sent
  }
  const O = OLD_ADDRESSES.pages, W = OLD_ADDRESSES.worker, N = NEW_ADDRESS

  it('lead to the same page on the new address, and nowhere in a loop', () => {
    for (const [file, path] of [['index.html', ''], ['entrainement/index.html', 'entrainement/'], ['confidentialite.html', 'confidentialite'], ['aide.html', 'aide']]) {
      expect(go(pages, file, O + path)).toBe(N + path)
      const html = page(pages, file)
      expect(html).toContain('<meta name="robots" content="noindex">')
      expect(html).toContain(`<link rel="canonical" href="${N}${path}">`)
      expect(html).toContain(`<meta property="og:url" content="${N}${path}">`)
    }
    expect(go(pages, '404.html', `${O}nimporte/quoi?x=1`)).toBe(`${N}?x=1`)
    expect(go(pages, 'index.html', `${O}#points`)).toBe(`${N}#points`)
    expect(go(worker, 'index.html', W)).toBe(`${N}entrainement/`)
    expect(go(worker, 'trois-points/index.html', `${W}trois-points/`)).toBe(N)
    expect(go(pages, 'index.html', N)).toBeNull()
    expect(page(pages, '_headers')).toContain('noindex')
    expect(readdirSync(pages)).not.toContain('functions')
  })

  const arrive = (to, sent) => importInto(to, unpack(new URL(sent).hash))

  it('carry progress from each old address, on any path', () => {
    for (const [dir, file, href] of [[worker, 'index.html', W], [pages, 'entrainement/index.html', `${O}entrainement/`], [pages, 'index.html', O]]) {
      const to = store()
      expect(arrive(to, go(dir, file, href, play(store(), 10, 20))).status).toBe('imported')
      expect([played(to), ...records(to)]).toEqual([2, 2, 2])
    }
  })

  // worker: 2 scenarios. troispoints: took them over (first version of the marker), then 1 more.
  const chain = () => {
    const old = play(store(), 10, 20)
    const middle = play(store(), 10, 20, 30)
    middle.setItem('permis_handover', '1766600000000')
    return { old, middle }
  }

  it('worker, then troispoints, then the new address: nothing lost, nothing counted twice', () => {
    const { old, middle } = chain()
    const to = store()
    // A worker page cached from before the move still points at troispoints.
    const cached = `${O}entrainement/${pack(collect(old)).fragment}`
    arrive(to, go(pages, 'entrainement/index.html', cached, middle))
    expect([played(to), ...records(to)]).toEqual([3, 3, 3])
    expect([played(middle), ...records(middle)]).toEqual([3, 3, 3])
  })

  it('both old addresses, in either order, and again later', () => {
    for (const order of [['worker', 'pages'], ['pages', 'worker']]) {
      const { old, middle } = chain()
      const to = play(store(), 40) // already played on the new address
      const from = { worker: () => go(worker, 'index.html', W, old), pages: () => go(pages, 'index.html', O, middle) }
      for (const name of [...order, ...order]) arrive(to, from[name]())
      expect([played(to), ...records(to)], order.join(' then ')).toEqual([4, 4, 4])
    }
  })

  it('two unrelated browsersful of progress add up', () => {
    const to = play(store(), 40)
    arrive(to, go(worker, 'index.html', W, play(store(), 10)))
    arrive(to, go(pages, 'index.html', O, play(store(), 30)))
    expect([played(to), ...records(to)]).toEqual([3, 3, 3])
  })

  it('never overwrites newer progress, nor brings back a cleared history', () => {
    const old = play(store(), 10, 20)
    old.setItem('permis_srs', JSON.stringify({ '01': { attempts: 1, correctStreak: 0, interval: 1, nextDue: 10_000_000, mastered: false } }))
    const to = store()
    arrive(to, go(worker, 'index.html', W, old))
    const newer = { '01': { attempts: 5, correctStreak: 2, interval: 1, nextDue: 90_000_000, mastered: false } }
    to.setItem('permis_srs', JSON.stringify(newer))
    to.removeItem('permis_history') // the "Effacer" button
    expect(arrive(to, go(worker, 'index.html', W, old)).status).toBe('already')
    expect(json(to, 'permis_srs')).toEqual(newer)
    expect(to.getItem('permis_history')).toBeNull()
    expect(played(to)).toBe(2)
    // What the old address records afterwards (a tab left open) still arrives.
    arrive(to, go(worker, 'index.html', W, play(old, 50)))
    expect(played(to)).toBe(3)
    expect(json(to, 'permis_history').map((h) => h.ts)).toEqual([51])
  })

  it('pass the progress along when the middle address cannot store it', () => {
    const cached = `${O}entrainement/${pack(collect(play(store(), 10))).fragment}`
    const full = { ...store(), setItem: () => { throw new Error('quota') } }
    const script = page(pages, 'entrainement/index.html')
    expect(script).toContain(PARAM)
    expect(go(pages, 'entrainement/index.html', cached, full)).toBeNull() // stops on the notice
    expect(hasImported(full)).toBe(false)
  })
})

describe('the former name', () => {
  // As a name: capitalised, or in one word. "trois points" in lower case is the exam's points.
  const FORMER = /Trois\s(?:&nbsp;)?points|TroisPoints(?!Core)|Questions voiture|Deux chiffres, trois points/
  const visible = (html) => html
    .replace(/<style>[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/data:[^"')\s]+/g, '')

  it('is nowhere in what a visitor reads', () => {
    const pages = {
      landing: read('public/trois-points/index.html'),
      trainer: read('index.html'),
      ...renderPages(),
    }
    for (const [name, html] of Object.entries(pages)) {
      expect(visible(html).match(FORMER)?.[0], name).toBeUndefined()
      expect(html.match(/<title>(.*?)<\/title>/)[1], name).toContain(PRODUCT_NAME)
      expect(html.match(/<title>(.*?)<\/title>/)[1], name).toMatch(/permis B/i)
    }
    for (const file of readdirSync(join(root, 'src'), { recursive: true }).filter((f) => f.endsWith('.js'))) {
      expect(read(join('src', file)).match(FORMER)?.[0], file).toBeUndefined()
    }
    expect(read('scripts/handover-page.mjs')).not.toMatch(FORMER)
  })
})
