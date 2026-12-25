// Builds dist/ for the Worker's address (verif-permis) once the new one answers:
// a page that hands the learner over, whatever the path. Only deployed from main.
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { NEW_ADDRESS } from './addresses.mjs';
import { writeHandover } from './handover-page.mjs';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const target = (process.env.NEW_ADDRESS || NEW_ADDRESS).replace(/\/?$/, '/');
const out = at(process.env.OUT_DIR || 'dist');

// "/" was the trainer on this address, /trois-points/ the landing page.
await writeHandover(out, { target, from: 'worker', home: '/entrainement/', absorb: false }, {
  'index.html': '/entrainement/',
  'trois-points/index.html': '/',
  'entrainement/index.html': '/entrainement/',
  'confidentialite.html': '/confidentialite',
  'aide.html': '/aide',
});
await writeFile(`${out}/_redirects`, `/trois-points/og.jpg ${target}og.jpg 302\n`);
console.log(`old address built: hands over to ${target}`);
