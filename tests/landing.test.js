/**
 * landing.test.js — the published copy of the landing page (public/trois-points/).
 * No browser: CI has no Playwright, so only the static files are checked.
 * Refresh the copy with "npm run build:landing".
 */
import { existsSync, readFileSync, statSync } from 'fs'
import { resolve, dirname, sep } from 'path'
import { fileURLToPath } from 'url'
import { describe, it, expect } from 'vitest'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public/trois-points')
const URL_ = 'https://verif-permis.amadou-g.workers.dev/trois-points/'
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
  // "/" is the trainer, "#..." stays in the page, "data:" and "https:" are not local files.
  return [...new Set(refs.filter(r => r && r !== '/' && !/^(#|%23|data:|https?:)/.test(r)))]
}

const isFile = (path) => existsSync(path) && statSync(path).isFile()

describe('published landing page', () => {
  it('exists', () => {
    expect(html).toContain('<title>Trois points</title>')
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
    expect(markup).toContain(`<meta property="og:image" content="${URL_}og.jpg">`)
    expect(markup).toContain(`<meta property="og:url" content="${URL_}">`)
    expect(markup).toContain(`<link rel="canonical" href="${URL_}">`)
    expect(isFile(resolve(root, 'og.jpg'))).toBe(true)
  })

  it('links to the trainer', () => {
    expect(markup).toMatch(/<a [^>]*href="\/"[^>]*>T’entraîner maintenant sur le site<\/a>/)
  })

  it('claims no App Store download', () => {
    expect(html).not.toMatch(/apps\.apple\.com|itunes\.apple\.com/i)
    expect(html).not.toMatch(/(Télécharg|Disponible (sur|dans))[^.<]{0,40}App(\s|&nbsp;)+Store/i)
    expect(html).toMatch(/pas encore dans l’App(\s|&nbsp;)+Store/)
  })
})
