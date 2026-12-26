/** The former slogan is gone: from what the site is built of, and from what is built. */
import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeHandover } from '../scripts/handover-page.mjs'
import { renderPages } from '../scripts/pages.mjs'

const OLD = /Tire(\s|&nbsp;)+un(\s|&nbsp;)+numéro|Tu(\s|&nbsp;)+sais(\s|&nbsp;)+répondre/i
const root = fileURLToPath(new URL('..', import.meta.url))
const files = (path) => {
  if (!existsSync(path)) return []
  if (!statSync(path).isDirectory()) return [path]
  return readdirSync(path).flatMap((n) => files(join(path, n)))
}
const holding = (paths) => paths.flatMap(files)
  .filter((f) => /\.(html|js|mjs|css|json|md)$/.test(f) && OLD.test(readFileSync(f, 'utf8')))

describe('the former slogan', () => {
  it('is not in the sources of the site', () => {
    expect(holding(['site.config.mjs', 'index.html', 'src', 'server', 'scripts', 'landing', 'public', 'README.md'].map((p) => join(root, p)))).toEqual([])
  })

  it('is not in any build lying here', () => {
    expect(holding(['dist', 'dist-pages', 'dist-old', 'dist-handover'].map((p) => join(root, p)))).toEqual([])
  })

  it('is not in the generated pages', async () => {
    for (const html of Object.values(renderPages())) expect(html).not.toMatch(OLD)
    const out = await mkdtemp(join(tmpdir(), 'slogan-'))
    await writeHandover(out, { target: 'https://example.org/', from: 'pages', home: '/', absorb: true }, { 'index.html': '/' })
    expect(holding([out])).toEqual([])
    await rm(out, { recursive: true, force: true })
  })

  it('would be noticed', () => {
    expect('Tire un numéro.\u00a0Tu sais répondre.').toMatch(OLD)
  })
})
