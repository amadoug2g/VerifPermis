/**
 * retire.test.js : what is published now that the web trainer is retired. Redirects, no API,
 * no binding, and no dead link in the built pages.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { NEW_ADDRESS } from '../scripts/addresses.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (p) => readFileSync(join(root, p), 'utf8')

let tmp
const dir = (name) => join(tmp, name)
beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'retire-'))
  for (const [script, out] of [['build-site', 'site'], ['build-old', 'worker'], ['build-handover', 'pages']]) {
    execFileSync(process.execPath, [join(root, `scripts/${script}.mjs`)], { env: { ...process.env, OUT_DIR: dir(out) }, stdio: 'pipe' })
  }
})
afterAll(() => rmSync(tmp, { recursive: true, force: true }))

/** Cloudflare's _redirects: the first rule that matches wins. */
const rules = (name) => readFileSync(join(dir(name), '_redirects'), 'utf8').trim().split('\n').map((l) => l.split(' '))
const follow = (name, path) => {
  const hit = rules(name).find(([from]) => (from.endsWith('*') ? path.startsWith(from.slice(0, -1)) : path === from))
  return hit ? [hit[1], Number(hit[2])] : null
}

describe('the new address', () => {
  it('sends the retired trainer, and everything under it, to the playable scenario', () => {
    for (const path of ['/entrainement', '/entrainement/', '/entrainement/index.html', '/entrainement/assets/a.js']) {
      expect(follow('site', path), path).toEqual(['/#points', 302])
    }
    for (const path of ['/', '/aide', '/confidentialite', '/entrainements']) expect(follow('site', path), path).toBeNull()
  })

  it('publishes no trainer, no AI and no binding, and the one Function is the form', () => {
    expect(existsSync(join(dir('site'), 'entrainement'))).toBe(false)
    expect(existsSync(join(dir('site'), 'reprise.js'))).toBe(false)
    expect(readdirSync(join(root, 'pages/functions'), { recursive: true }).sort()).toEqual(['api', join('api', 'tell.js')])
    expect(read('pages/functions/api/tell.js')).not.toMatch(/evaluate|env\.AI|LIMITER|workers-ai|import /i)
    expect(existsSync(join(dir('site'), 'functions'))).toBe(false)
    expect(existsSync(join(dir('site'), '_worker.js'))).toBe(false)
    for (const file of ['pages/wrangler.toml', 'wrangler.toml']) {
      expect(read(file), file).not.toMatch(/^\s*(\[\[?(ai|durable_objects|kv_namespaces|d1_databases|services)\b|main\s*=)/m)
    }
    const ci = read('.github/workflows/ci.yml')
    expect(ci).not.toMatch(/workers\/limiter|limiter/i)
    const files = readdirSync(dir('site'), { recursive: true }).filter((f) => /\.(html|js)$/.test(f))
    for (const f of files) expect(readFileSync(join(dir('site'), f), 'utf8'), f).not.toMatch(/api\/evaluate|localStorage\.|reprise=/)
  })

  it('has no dead link: every internal link, file and anchor resolves', () => {
    const site = dir('site')
    const pages = readdirSync(site).filter((f) => f.endsWith('.html'))
    expect(pages.sort()).toEqual(['404.html', 'aide.html', 'confidentialite.html', 'index.html'])
    // Cloudflare Pages serves /aide from aide.html.
    const file = (path) => [path, `${path}.html`, join(path, 'index.html')].map((p) => join(site, p)).find((p) => existsSync(p) && statSync(p).isFile())
    let checked = 0
    for (const page of pages) {
      const html = readFileSync(join(site, page), 'utf8').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '$1</script>')
      const refs = [...html.matchAll(/\s(src|href|srcset)="([^"]*)"/g)]
        .flatMap(([, name, value]) => (name === 'srcset' ? value.split(',').map((v) => v.trim().split(/\s+/)[0]) : [value]))
      for (const [, url] of html.matchAll(/url\(\s*['"]?([^'")]+)/g)) refs.push(url)
      for (const ref of refs) {
        if (/^(data:|mailto:|%23)/.test(ref)) continue
        if (ref === 'https://signed-ace.vercel.app/') continue // the signature
        if (/^https?:/.test(ref) && !ref.startsWith(NEW_ADDRESS)) throw new Error(`${page}: outside link ${ref}`)
        const url = new URL(ref, `${NEW_ADDRESS}${page === 'index.html' ? '' : page.replace('.html', '')}`)
        const target = file(url.pathname)
        expect(target, `${page}: ${ref}`).toBeDefined()
        if (url.hash && !ref.startsWith('#chrome')) expect(readFileSync(target, 'utf8'), `${page}: ${ref}`).toContain(`id="${url.hash.slice(1)}"`)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(30)
  })
})

describe('the former addresses', () => {
  it.each(['worker', 'pages'])('%s only redirects, keeping the two text pages', (name) => {
    for (const page of ['aide', 'confidentialite']) {
      expect(follow(name, `/${page}`)).toEqual([`${NEW_ADDRESS}${page}`, 302])
      expect(follow(name, `/${page}.html`)).toEqual([`${NEW_ADDRESS}${page}`, 302])
    }
    for (const path of ['/', '/entrainement/', '/trois-points/', '/index.html', '/nimporte/quoi']) {
      expect(follow(name, path), path).toEqual([NEW_ADDRESS, 302])
    }
    expect(follow(name, '/trois-points/og.jpg')).toEqual([`${NEW_ADDRESS}og.jpg`, 302])
  })

  // No script runs there any more: what a browser stored is neither moved nor erased.
  it.each(['worker', 'pages'])('%s runs no script', (name) => {
    for (const f of readdirSync(dir(name)).filter((f) => f.endsWith('.html'))) {
      expect(readFileSync(join(dir(name), f), 'utf8')).not.toMatch(/<script|localStorage/i)
    }
  })
})

describe('the privacy and help pages', () => {
  it('say what is true without the trainer', () => {
    const text = (n) => readFileSync(join(dir('site'), n), 'utf8').replace(/\u00a0/g, ' ')
    const privacy = text('confidentialite.html')
    expect(privacy).toContain('Le site n’enregistre rien dans ton navigateur. Il n’envoie que le contenu de son formulaire, une fois validé.')
    expect(privacy).toContain('Pour les effacer')
    expect(privacy).not.toMatch(/Évaluer par l’IA|envoie la question/)
    const help = text('aide.html')
    expect(help).not.toMatch(/correction à l’IA|sur le site : efface/i)
  })
})
