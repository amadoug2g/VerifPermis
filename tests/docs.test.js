/**
 * docs.test.js : GitHub Pages (docs/) only sends visitors on to the new address.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { NEW_ADDRESS, OLD_ADDRESSES } from '../scripts/addresses.mjs'

const dir = new URL('../docs/', import.meta.url)
const read = (name) => readFileSync(new URL(name, dir), 'utf8')

describe('GitHub Pages: the old page is a redirect', () => {
  const page = read('index.html')

  it('sends to the new address, with and without scripts', () => {
    expect(page).toContain(`location.replace('${NEW_ADDRESS}')`)
    expect(page).toContain(`<meta http-equiv="refresh" content="0; url=${NEW_ADDRESS}">`)
    expect(page).toContain(`<link rel="canonical" href="${NEW_ADDRESS}">`)
    expect(page).toContain(`<a href="${NEW_ADDRESS}">`)
    expect(page).toContain('<meta name="robots" content="noindex">')
  })

  it('answers deep paths the same way', () => {
    expect(readdirSync(dir).sort()).toEqual(['404.html', 'index.html'])
    expect(read('404.html')).toBe(page)
  })

  it('keeps nothing of the old page and loads nothing from elsewhere', () => {
    for (const old of Object.values(OLD_ADDRESSES)) expect(page).not.toContain(new URL(old).host)
    expect(page).not.toMatch(/VerifPermis|github|Vitest|Llama|serveur|—/i)
    const addresses = page.match(/https?:\/\/[^"')\s]+/g)
    expect(new Set(addresses)).toEqual(new Set([NEW_ADDRESS]))
    expect(page).not.toMatch(/\ssrc=|@import|url\(|localStorage|sessionStorage|cookie/i)
  })
})
