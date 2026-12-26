// Assembles the new address into dist-pages/: the landing page at /, /aide, /confidentialite and
// the 404 page. The web trainer is retired: /entrainement redirects to the landing page's scenario.
// The landing source of truth stays public/trois-points/. Usage: node scripts/build-site.mjs [--noindex]
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rewriteLanding, NEW } from './rewrite-landing.mjs';
import { OLD_ADDRESSES } from './addresses.mjs';
import { renderPages, lacksContact } from './pages.mjs';
import { PLAY, SITE_REDIRECTS } from './redirects.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const noindex = process.argv.includes('--noindex');
const out = resolve(root, process.env.OUT_DIR || 'dist-pages');
const to = (name) => resolve(out, name);

// Apple's privacy and support pages need a real contact. Local and preview builds may go without.
if (lacksContact()) {
  console.error('build-site: CONTACT is empty in site.config.mjs. Fill it in, or pass --allow-empty-contact for a local or preview build.');
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(at('public/trois-points'), out, { recursive: true });
for (const f of ['favicon.ico', 'apple-touch-icon.png']) await cp(at(`public/${f}`), to(f));
await writeFile(to('_redirects'), SITE_REDIRECTS);

const meta = '<meta name="robots" content="noindex">';
const addMeta = (html) => {
  if (!noindex) return html;
  if (!html.includes('<head>')) throw new Error('build-site: no <head> to mark noindex');
  return html.replace('<head>', `<head>\n${meta}`);
};
await writeFile(to('index.html'), addMeta(rewriteLanding(await readFile(to('index.html'), 'utf8'))));
for (const [name, html] of Object.entries(renderPages())) await writeFile(to(name), addMeta(html));
if (noindex) await writeFile(to('_headers'), '/*\n  X-Robots-Tag: noindex\n');

// Without a 404.html, Pages would serve the landing page under any unknown address.
await writeFile(to('404.html'), addMeta(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><title>Page introuvable</title>
<style>body{margin:0;background:#0E1013;color:#F5F6F7;font:1rem/1.6 "B612",system-ui,sans-serif;text-align:center;padding:18vh 20px}h1{font-size:1.8rem;line-height:1.2}a{display:inline-flex;align-items:center;justify-content:center;min-height:44px;min-width:44px;margin:0 10px;color:#F5F6F7;text-underline-offset:4px}a:focus-visible{outline:3px solid #409CFF;outline-offset:3px}</style></head>
<body><h1>Page introuvable</h1><p><a href="/">Accueil</a><a href="${PLAY}">T’entraîner</a></p></body></html>
`));

for (const name of ['index.html', 'confidentialite.html', 'aide.html', '404.html']) {
  const html = await readFile(to(name), 'utf8');
  for (const old of Object.values(OLD_ADDRESSES)) {
    // The privacy page names a former address, to say how to erase what it stored.
    if (name !== 'confidentialite.html' && html.includes(new URL(old).host)) throw new Error(`build-site: ${name} still names ${old}`);
  }
}
console.log(`dist-pages ready for ${NEW}${noindex ? ' (noindex)' : ''}`);
