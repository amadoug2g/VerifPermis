/**
 * offer.test.js : the one setting that decides which scenarios the site offers
 * (site.config.mjs), for both of its values.
 */
import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { CONTACT, OPEN_SCENARIOS, isOpen } from '../site.config.mjs'
import { openScenarios } from '../scripts/open-scenarios.mjs'
import { playableScenarios } from '../landing/playable.mjs'
import { renderPages, lacksContact } from '../scripts/pages.mjs'
import { handleEvaluate, openKeys } from '../server/evaluate.js'
import { SCENARIOS } from '../src/data/scenarios.js'

const root = fileURLToPath(new URL('..', import.meta.url))
const FEW = ['01', '12', '15']
const texts = (s) => [s.q1, s.a1, s.explain1, s.q2, s.a2, s.explain2, s.q3, s.a3, s.explain3]
// Texts that only closed scenarios use: several scenarios share some questions.
const openTexts = new Set(SCENARIOS.filter((s) => isOpen(s.id, FEW)).flatMap(texts))
const closedOnly = SCENARIOS.filter((s) => !isOpen(s.id, FEW))
const secret = [...new Set(closedOnly.flatMap(texts))].filter((t) => ![...openTexts].some((o) => o.includes(t)))

it('offers existing scenarios, the landing examples among them, or all of them', () => {
  if (OPEN_SCENARIOS === 'all') return
  expect(OPEN_SCENARIOS.every((id) => SCENARIOS.some((s) => s.id === id))).toBe(true)
  expect(OPEN_SCENARIOS).toEqual(expect.arrayContaining(['12', '15']))
})

describe('the built trainer', () => {
  const dirs = []
  const bundle = async (setting) => {
    const outDir = await mkdtemp(join(tmpdir(), 'offer-'))
    dirs.push(outDir)
    await build({ configFile: false, root, logLevel: 'silent', publicDir: false, plugins: [openScenarios(setting)], build: { outDir, emptyOutDir: true } })
    const names = await readdir(join(outDir, 'assets'))
    return (await Promise.all(names.map((n) => readFile(join(outDir, 'assets', n), 'utf8')))).join('\n')
  }
  let few, all
  beforeAll(async () => { few = await bundle(FEW); all = await bundle('all') }, 60_000)
  afterAll(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))))

  it('holds only the open scenarios', () => {
    expect(secret.length).toBeGreaterThan(500)
    expect(secret.filter((t) => few.includes(t))).toEqual([])
    for (const t of openTexts) expect(few).toContain(t)
  })

  it('holds the hundred with "all"', () => {
    expect(secret.filter((t) => !all.includes(t))).toEqual([])
  })
})

describe('/api/evaluate', () => {
  const ORIGIN = 'https://100verifs.pages.dev'
  const closed = closedOnly.find((s) => !openTexts.has(s.q1))
  const status = async (s, open) => {
    const env = { AI: { run: vi.fn(async () => ({ response: '{"label":"Correct","comment":"Oui."}' })) } }
    const res = await handleEvaluate(new Request(`${ORIGIN}/api/evaluate`, {
      method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json' },
      body: JSON.stringify({ question: s.q1, officialAnswer: s.a1, userAnswer: 'Ici.' }),
    }), env, open)
    if (res.status !== 200) expect(env.AI.run).not.toHaveBeenCalled()
    return res.status
  }

  it('grades the open scenarios only', async () => {
    expect(await status(SCENARIOS.find((s) => s.id === '12'), openKeys(FEW))).toBe(200)
    expect(await status(closed, openKeys(FEW))).toBe(400)
  })

  it('grades everything with "all"', async () => {
    expect(await status(closed, openKeys('all'))).toBe(200)
  })
})

describe('privacy and help pages', () => {
  it('say how many scenarios the site holds, only when it is a few', () => {
    const few = playableScenarios(FEW).length, all = playableScenarios('all').length
    expect(few).toBeGreaterThan(0)
    expect(all).toBeGreaterThan(few)
    expect(renderPages({ open: FEW })['aide.html']).toContain(`jouer ${few} scénarios d’exemple en entier`)
    expect(renderPages({ open: 'all' })['aide.html']).toContain(`jouer ${all} scénarios en entier`)
  })

  it('show a placeholder while there is no contact, and the contact once there is one', () => {
    for (const html of Object.values(renderPages({ contact: '' }))) expect(html).toContain('[contact à renseigner]')
    for (const html of Object.values(renderPages({ contact: 'aide@example.org' }))) expect(html).toContain('mailto:aide@example.org')
  })

  it('need no script', () => {
    for (const html of Object.values(renderPages())) expect(html).not.toContain('<script')
  })

  it('stop the production build while the contact is empty', () => {
    expect(lacksContact('', ['node', 'build-site.mjs'])).toBe(true)
    expect(lacksContact('', ['node', 'build-site.mjs', '--allow-empty-contact'])).toBe(false)
    expect(lacksContact(CONTACT, ['node', 'build-site.mjs'])).toBe(false)
  })

  it('give the public contact as a mailto link, in the page only', () => {
    for (const html of Object.values(renderPages())) {
      expect(html).toContain(`<a href="mailto:${CONTACT}">`)
      expect(html.slice(0, html.indexOf('<body>'))).not.toContain(CONTACT)
    }
  })
})
