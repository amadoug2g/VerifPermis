// Builds dist-handover/ for the former Pages project (troispoints.pages.dev): same paths,
// noindex, progress carried. Only ci.yml deploys it, after the new address passed its check.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NEW_ADDRESS } from './addresses.mjs';
import { writeHandover } from './handover-page.mjs';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const target = (process.env.NEW_ADDRESS || NEW_ADDRESS).replace(/\/?$/, '/');
const out = at(process.env.OUT_DIR || 'dist-handover');

await writeHandover(out, { target, from: 'pages', home: '/', absorb: true }, {
  'index.html': '/',
  'entrainement/index.html': '/entrainement/',
  'confidentialite.html': '/confidentialite',
  'aide.html': '/aide',
  '404.html': '/', // any other path
});
await writeFile(`${out}/_headers`, '/*\n  X-Robots-Tag: noindex\n');
console.log(`former Pages address built: hands over to ${target}`);
