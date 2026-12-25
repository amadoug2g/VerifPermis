/** A photo link is only rendered for a file that exists in public/photos. */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { photoLink } from '../src/utils/photos.js'

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url))

describe('photo link', () => {
  it('is rendered when the file exists', () => {
    expect(photoLink('capot.jpg', ['capot.jpg'])).toContain('href="./photos/capot.jpg"')
  })

  it('is left out when the file is missing, or there is none', () => {
    expect(photoLink('capot.jpg', [])).toBe('')
    expect(photoLink('', ['capot.jpg'])).toBe('')
    expect(photoLink(undefined, ['capot.jpg'])).toBe('')
  })

  it('knows what is in public/photos', () => {
    const files = existsSync(at('public/photos')) ? readdirSync(at('public/photos')) : []
    expect(__PHOTOS__).toEqual(files)
  })

  it('is the only way both cards link to a photo', () => {
    for (const card of ['QuestionCard', 'ReviewCard']) {
      const source = readFileSync(at(`src/components/${card}.js`), 'utf8')
      expect(source).toContain('photoLink(')
      expect(source).not.toContain('./photos/')
    }
  })
})
