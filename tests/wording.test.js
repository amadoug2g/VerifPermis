/**
 * The interface does not narrate "tu + verb": imperatives and descriptions instead.
 * "ton", "ta", "tes" and "te" are fine. The tagline, approved as it is, is the one exception.
 * Questions and answers are content, checked elsewhere.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { TAGLINE } from '../site.config.mjs'
import { renderPages } from '../scripts/pages.mjs'
import { MESSAGES, CORRECT_COMMENT } from '../server/evaluate.js'

const read = (p) => readFileSync(fileURLToPath(new URL(`../${p}`, import.meta.url)), 'utf8')
// "tu" as a word of its own, or inverted ("peux-tu").
const TU = /(?<![\p{L}])tu(?![\p{L}])/giu
const found = (text) => [...text.replaceAll(TAGLINE, '').matchAll(TU)]
  .map((m) => text.replaceAll(TAGLINE, '').slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' '))
// What a reader can get from markup: text and attributes, not styles, scripts or comments.
const markup = (html) => html.replace(/<!--[\s\S]*?-->|<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/g, ' ')
const code = (js) => js.replace(/\/\*[\s\S]*?\*\/|(?<![:\\'"`])\/\/.*$/gm, ' ')

describe('no "tu" as a subject', () => {
  it('in the published landing page', () => {
    // The official question, its rewording and its explanation come from content.json.
    const page = markup(read('public/trois-points/index.html'))
      .replace(/<p class="(q|why|why-line|official)"[^>]*>[\s\S]*?<\/p>/g, ' ')
    expect(found(page)).toEqual([])
  })

  it('in what the landing script and its build write', () => {
    for (const f of ['landing/src/main.js', 'landing/src/schedule.js', 'landing/src/index.html']) {
      expect(found(f.endsWith('.js') ? code(read(f)) : markup(read(f))), f).toEqual([])
    }
    // The one regular expression that looks for "-tu" in official questions is not a text.
    expect(found(code(read('landing/build.mjs')).replace('(?:il|tu|t-il)', '')), 'landing/build.mjs').toEqual([])
  })

  it('in /confidentialite and /aide', () => {
    for (const open of ['all', ['12']]) {
      for (const [name, html] of Object.entries(renderPages({ open }))) expect(found(markup(html)), name).toEqual([])
    }
  })

  it('in the trainer and the pages around it', () => {
    expect(found(markup(read('index.html')))).toEqual([])
    const files = ['src/main.js', ...['components', 'utils', 'core'].flatMap((d) => readdirSync(fileURLToPath(new URL(`../src/${d}`, import.meta.url)))
      .filter((n) => n.endsWith('.js') && !n.includes('.test.')).map((n) => `src/${d}/${n}`)), 'scripts/handover-page.mjs', 'scripts/build-site.mjs']
    for (const f of files) {
      let source = code(read(f))
      // Prompts to the model are not shown to anyone.
      if (f === 'src/core/LLMService.js') source = source.replace(/function buildEvalPrompt[\s\S]*?(?=export function parseEvalResponse)/, '')
      expect(found(source), f).toEqual([])
    }
  })

  // The rest of server/ is prompt and grading text, which nobody reads on screen.
  it('in what the API answers to a visitor', () => {
    for (const [code, text] of Object.entries({ ...MESSAGES, correct: CORRECT_COMMENT })) expect(found(text), code).toEqual([])
  })

  it('catches it', () => {
    expect(found('Tu lances le compteur.')).toHaveLength(1)
    expect(found('Peux-tu venir ?')).toHaveLength(1)
    expect(found(`${TAGLINE} Ta voiture, tes feux, turbo.`)).toEqual([])
  })
})
