/**
 * landing.test.js — the published copy of the landing page (public/trois-points/).
 * No browser: CI has no Playwright, so only the static files are checked.
 * Refresh the copy with "npm run build:landing".
 */
import { existsSync, readFileSync, statSync } from 'fs'
import { resolve, dirname, sep } from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'
import { BASE_URL } from '../landing/base.mjs'
import { playableScenarios } from '../landing/playable.mjs'
import { PRODUCT_NAME, TAGLINE, OPEN_SCENARIOS, isOpen } from '../site.config.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public/trois-points')
const page = resolve(root, 'index.html')
const html = existsSync(page) ? readFileSync(page, 'utf-8') : ''
// Attributes are read from the markup only: inline scripts build their own strings.
const markup = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, '$1</script>')

const localFiles = () => {
  const refs = []
  for (const [, name, value] of markup.matchAll(/\s(src|href|srcset|poster)="([^"]*)"/g)) {
    // Only srcset holds a comma-separated list; a data: URL contains commas too.
    refs.push(...(name === 'srcset' ? value.split(',').map(v => v.trim().split(/\s+/)[0]) : [value]))
  }
  for (const [, value] of markup.matchAll(/url\(\s*['"]?([^'")]+)/g)) refs.push(value)
  // "#..." stays in the page, "data:" and "https:" are not local files.
  return [...new Set(refs.filter(r => r && !['/confidentialite', '/aide'].includes(r) && !/^(#|%23|data:|https?:)/.test(r)))]
}

const isFile = (path) => existsSync(path) && statSync(path).isFile()

describe('published landing page', () => {
  it('exists', () => {
    expect(html).toContain(`<title>${PRODUCT_NAME} · Les questions orales du permis B</title>`)
  })

  it('only references local files that exist, with relative paths', () => {
    const files = localFiles()
    expect(files.length).toBeGreaterThan(0)
    const broken = files.filter(f => {
      const path = resolve(root, f)
      return f.startsWith('/') || !path.startsWith(root + sep) || !isFile(path)
    })
    expect(broken).toEqual([])
  })

  it('has an absolute share image, share address and canonical address', () => {
    expect(markup).toContain(`<meta property="og:image" content="${BASE_URL}og.jpg">`)
    expect(markup).toContain(`<meta property="og:url" content="${BASE_URL}">`)
    expect(markup).toContain(`<link rel="canonical" href="${BASE_URL}">`)
    expect(isFile(resolve(root, 'og.jpg'))).toBe(true)
  })

  it('opens on the headline', () => {
    expect(markup.replace('<br>', '')).toContain(`<h1 id="h1">${TAGLINE}</h1>`)
  })

  // The sign-up section has its own words, checked below.
  it('says twice only that the app is not out, the sign-up section apart', () => {
    const text = markup.replace(/<meta[^>]*>|<style>[\s\S]*?<\/style>|<section class="sortie"[\s\S]*?<\/section>/g, '')
    const top = OPEN_SCENARIOS === 'all' ? /Bientôt sur iPhone/g : /Les 100 arrivent dans l’app iPhone/g
    expect(text.match(top)).toHaveLength(1)
    expect(text.match(/pas encore dans l’App(\s|&nbsp;)+Store/g)).toHaveLength(1)
    expect(text).not.toMatch(/pas encore sortie|avant sa sortie/)
  })

  // Fails when site.config.mjs changed and "npm run build:landing" was not run.
  it('was built with the scenarios the site offers, and holds no other', () => {
    const playable = JSON.parse(html.match(/"playable":(\[[^\]]*\])/)[1])
    if (OPEN_SCENARIOS === 'all') return expect(playable.length).toBeGreaterThan(3)
    expect(playable.sort()).toEqual([...OPEN_SCENARIOS].sort())
    const content = JSON.parse(readFileSync(resolve(root, '../../content/content.json'), 'utf-8'))
    const open = new Set(content.scenarios.filter(s => isOpen(s.number)).flatMap(s => s.questions))
    const plain = html.replace(/\u00a0/g, ' ')
    const leaked = Object.values(content.questions)
      .filter(q => !open.has(q.id) && !Object.values(content.questions).some(o => open.has(o.id) && o.ask === q.ask))
      .filter(q => plain.includes(q.ask))
    expect(leaked.map(q => q.id)).toEqual([])
  })

  it('links to the privacy and help pages', () => {
    expect(markup).toContain('href="/confidentialite"')
    expect(markup).toContain('href="/aide"')
  })

  it('leads to its own playable scenario, and never to the retired trainer', () => {
    expect(markup).toMatch(/<a [^>]*href="#points"[^>]*>(T’entraîner maintenant|Essayer les \d+ exemples)<\/a>/)
    expect(markup).toContain('id="points"')
    expect(markup).not.toMatch(/href="(\/|[^"]*entrainement[^"]*)"/)
  })

  it('gives the true number of scenarios it can play, and promises no AI on the web', () => {
    const n = JSON.parse(html.match(/"playable":(\[[^\]]*\])/)[1]).length
    expect(n).toBe(playableScenarios().length)
    if (OPEN_SCENARIOS === 'all') expect(markup).toContain(`${n} scénarios à jouer sur cette page`)
    expect(markup.replace(/<style>[\s\S]*?<\/style>/g, '')).not.toMatch(/\bIA\b|intelligence artificielle|sur le site<\/a>/i)
  })

  it('ends on the form "me prévenir", which needs scripts and says so', () => {
    const at = markup.indexOf('<section class="sortie" id="sortie"')
    const section = markup.slice(at, markup.indexOf('</section>', at))
    expect(markup.indexOf('<section', at + 1)).toBe(-1)
    for (const words of ['Un e-mail le jour de la sortie', 'Un seul message à sa sortie, et c’est tout.', 'Ton e-mail', 'Sur quel téléphone', 'Date de l’examen', 'Facultatif', 'Je veux bien tester l’app avant sa sortie', 'Me prévenir', 'Ton adresse sert à cela et à rien d’autre.']) {
      expect(section.replace(/\u00a0/g, ' '), words).toContain(words)
    }
    expect(section).toContain('<form id="tell" class="js-only"')
    expect(section).toMatch(/class="nojs-note">[^<]*<a href="\/aide">/)
    expect(section).not.toMatch(/@|Intéressé|invitation/i)
    expect(markup.match(/href="#sortie"/g)).toHaveLength(2)
  })

  it('claims no App Store download', () => {
    expect(html).not.toMatch(/apps\.apple\.com|itunes\.apple\.com/i)
    expect(html).not.toMatch(/(Télécharg|Disponible (sur|dans))[^.<]{0,40}App(\s|&nbsp;)+Store/i)
    expect(html).toMatch(/pas encore dans l’App(\s|&nbsp;)+Store/)
  })
})
