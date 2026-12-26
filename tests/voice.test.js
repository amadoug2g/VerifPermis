// The product never narrates "tu + verb": instructions are imperative, explanations describe the
// car or the danger. Official questions and answers are quoted as published and are not checked.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { TAGLINE } from '../site.config.mjs'

const root = new URL('../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')

// "tu" as a word, inverted ("règles-tu") or clipped ("t’as", "t’es").
const TU = /(?<!\p{L})(tu|t[’'](as|es))(?!\p{L})/iu
const offenders = (entries) => entries.filter(([, text]) => TU.test(text))

const swiftFiles = (dir) => readdirSync(new URL(dir, root), { recursive: true })
  .filter((f) => f.endsWith('.swift'))
  .map((f) => `${dir}/${f}`)

/** The string literals of a Swift file, comments left aside. */
const literals = (source) => source
  .split('\n')
  .flatMap((line) => line.match(/"(?:\\.|[^"\\])*"|\/\/.*/g) ?? [])
  .filter((token) => token.startsWith('"'))

describe('no "tu" in the copy', () => {
  it('knows what it is looking for', () => {
    for (const s of ['Tu pars.', 'et tu pars', 'Où la règles-tu ?', 'T’as vu ?']) expect(TU.test(s), s).toBe(true)
    for (const s of ['Une vertu', 'Ta réponse', 'Pour t’entraîner', 'Situé à gauche']) expect(TU.test(s), s).toBe(false)
  })

  it('in the questions written for the product', () => {
    const { questions } = JSON.parse(read('content/content.json'))
    const entries = Object.values(questions).flatMap((q) => [
      ...['reask', 'why', 'note'].filter((f) => q[f]).map((f) => [`${q.id} ${f}`, q[f]]),
      ...(q.points ?? []).map((p, i) => [`${q.id} points[${i}]`, p.text]),
    ])
    expect(offenders(entries)).toEqual([])
  })

  it('in the descriptions of the parts of the car', () => {
    const parts = JSON.parse(read('scenes/scenes.json'))
    expect(offenders(parts.map((p) => [p.id, p.role]))).toEqual([])
  })

  it('in the iPhone app', () => {
    const files = [...swiftFiles('ios/App'), ...swiftFiles('ios/Core/Sources')]
    expect(files.length).toBeGreaterThan(10)
    const entries = files.flatMap((f) => literals(read(f)).map((text) => [f, text]))
    expect(offenders(entries)).toEqual([])
  })

  it('and the app shows the slogan of the site', () => {
    const app = read('ios/App/Views/OnboardingView.swift').replaceAll('\\u{00A0}', '\u00a0')
    expect(app).toContain(`Text("${TAGLINE}")`)
  })

  it('in the App Store description', () => {
    const quoted = read('ios/APPSTORE.md').split('\n').filter((line) => line.startsWith('>'))
    expect(quoted.length).toBeGreaterThan(5)
    expect(offenders(quoted.map((line) => ['ios/APPSTORE.md', line]))).toEqual([])
  })
})
