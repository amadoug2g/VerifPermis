// Assembles the new address into dist-pages/: landing page at /, trainer at /entrainement/.
// The landing source of truth stays public/trois-points/. Usage: node scripts/build-site.mjs [--noindex]
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { rewriteLanding, NEW } from './rewrite-landing.mjs';
import { OLD_ADDRESSES } from './addresses.mjs';
import { inline } from './handover-page.mjs';
import { renderPages, lacksContact } from './pages.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const noindex = process.argv.includes('--noindex');
const out = at('dist-pages');

// Apple's privacy and support pages need a real contact. Local and preview builds may go without.
if (lacksContact()) {
  console.error('build-site: CONTACT is empty in site.config.mjs. Fill it in, or pass --allow-empty-contact for a local or preview build.');
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
execFileSync(at('node_modules/.bin/vite'), ['build', '--base=/entrainement/', '--outDir', 'dist-pages/entrainement'], { cwd: root, stdio: 'inherit' });
await rm(at('dist-pages/entrainement/trois-points'), { recursive: true });
await cp(at('public/trois-points'), out, { recursive: true });
for (const f of ['favicon.ico', 'apple-touch-icon.png']) await cp(at(`public/${f}`), at(`dist-pages/${f}`));

const meta = '<meta name="robots" content="noindex">';
const addMeta = (html) => {
  if (!noindex) return html;
  if (!html.includes('<head>')) throw new Error('build-site: no <head> to mark noindex');
  return html.replace('<head>', `<head>\n${meta}`);
};
await writeFile(at('dist-pages/index.html'), addMeta(rewriteLanding(await readFile(at('dist-pages/index.html'), 'utf8'))));
for (const [name, html] of Object.entries(renderPages())) await writeFile(at(`dist-pages/${name}`), addMeta(html));
const trainer = at('dist-pages/entrainement/index.html');
await writeFile(trainer, addMeta(await readFile(trainer, 'utf8')));
if (noindex) await writeFile(at('dist-pages/_headers'), '/*\n  X-Robots-Tag: noindex\n');

// Without a 404.html, Pages would serve the landing page under any unknown address.
await writeFile(at('dist-pages/404.html'), addMeta(`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page introuvable</title></head>
<body style="font-family:sans-serif;text-align:center;padding:48px 20px"><h1>Page introuvable</h1><p><a href="/">Accueil</a> · <a href="/entrainement/">T’entraîner</a></p></body></html>
`));

// Every root-absolute address of the trainer must live under /entrainement/.
for (const name of await readdir(at('dist-pages/entrainement'), { recursive: true })) {
  if (!/\.(html|js|css)$/.test(name)) continue;
  const text = await readFile(at(`dist-pages/entrainement/${name}`), 'utf8');
  const bad = [...text.matchAll(/(?:\s(?:src|href)=["']|url\(["']?)(\/(?!entrainement\/|\/|confidentialite"|aide")[^"')\s]*)/g)].map((m) => m[1]);
  if (bad.length) throw new Error(`build-site: ${name} points outside /entrainement/: ${bad.join(' ')}`);
}
// Old links can lead to any page: each one takes the progress over (the trainer does it itself).
await writeFile(at('dist-pages/reprise.js'), `(function () {\n${await inline('src/utils/handover.js', 'src/utils/receive.js')}\n})()\n`);
for (const name of ['index.html', 'confidentialite.html', 'aide.html']) {
  const file = at(`dist-pages/${name}`);
  const html = await readFile(file, 'utf8');
  if (!html.includes('</head>')) throw new Error(`build-site: no </head> in ${name}`);
  await writeFile(file, html.replace('</head>', () => '<script src="/reprise.js" defer></script>\n</head>'));
  for (const old of Object.values(OLD_ADDRESSES)) {
    if (html.includes(new URL(old).host)) throw new Error(`build-site: ${name} still names ${old}`);
  }
}
console.log(`dist-pages ready for ${NEW}${noindex ? ' (noindex)' : ''}`);
