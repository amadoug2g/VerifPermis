/**
 * signature.test.js : the page carries the signature kit byte for byte, with three changes.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { CHANGES, signature } from '../landing/signature.mjs'

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const kit = read('landing/kit/signature.html')
const rebuilt = kit
  .replace("PROJECT='two-sofas'", "PROJECT='100-verifs'")
  .replace('--accent:#ffbe73', '--accent:#ffd21f')
  .replace('aria-label="Signed acé. See my other projects"', 'aria-label="Signé acé. Voir mes autres projets"')

describe('the signature', () => {
  it('differs from the kit by the project, the accent and the label only', () => {
    expect(CHANGES).toHaveLength(3)
    expect(signature()).toBe(rebuilt)
    expect(rebuilt).not.toBe(kit)
  })

  it('is in the built page exactly, inside the footer and above the legal line', () => {
    const page = Buffer.from(read('public/trois-points/index.html'))
    const at = page.indexOf(Buffer.from(rebuilt))
    expect(at).toBeGreaterThan(0)
    expect(page.indexOf(Buffer.from(rebuilt), at + 1)).toBe(-1)
    expect(at).toBeGreaterThan(page.indexOf('<footer>'))
    expect(at).toBeLessThan(page.indexOf('class="legal"'))
  })
})
