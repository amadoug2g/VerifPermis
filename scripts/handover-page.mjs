// The page left at an old address: it sends the learner to the same page of the new one,
// with their progress in the URL fragment. Belongs to the retired web trainer: nothing published
// uses it, the former addresses only redirect (redirects.mjs). Kept, with its tests.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCT_NAME } from '../site.config.mjs';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

/** handover.js (and more) as plain script text. */
export async function inline(...files) {
  const sources = await Promise.all(files.map((f) => readFile(at(f), 'utf8')));
  return sources.join('\n').replace(/^import .*$/gm, '').replace(/^export /gm, '');
}

// Old path (without index.html, .html or a trailing slash) -> same page on the new address.
const PATHS = { '/entrainement': '/entrainement/', '/confidentialite': '/confidentialite', '/aide': '/aide', '/trois-points': '/' };

/**
 * from: 'worker' or 'pages'. home: where "/" of the old address leads.
 * absorb: an incoming progress fragment is first merged here (old links chain).
 */
async function render({ target, from, home, absorb, path }) {
  const dest = new URL(path, target).href;
  const title = `${PRODUCT_NAME} (permis B) a changé d’adresse`;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<meta name="description" content="Les questions dans la voiture du permis B : ${PRODUCT_NAME} est à une nouvelle adresse.">
<link rel="canonical" href="${dest}">
<meta property="og:title" content="${PRODUCT_NAME} · permis B">
<meta property="og:url" content="${dest}">
<meta property="og:image" content="${target}og.jpg">
<noscript><meta http-equiv="refresh" content="0; url=${dest}"></noscript>
<style>body{font:16px/1.5 -apple-system,sans-serif;max-width:480px;margin:0 auto;padding:48px 20px;text-align:center;background:#0d0f18;color:#e6e9f8}a,button{color:#a5b4fc;font:inherit}button{background:none;border:1px solid #353c5e;border-radius:8px;padding:8px 14px;cursor:pointer}</style>
</head>
<body>
<h1>Le site a changé d’adresse</h1>
<p><a id="go" href="${dest}">Continuer vers ${PRODUCT_NAME}</a></p>
<div id="notice" hidden>
<p>Tout ne peut pas être transféré. Garde une copie avant de continuer. Rien n’est effacé ici.</p>
<p><button id="save" type="button">Télécharger ma progression</button></p>
</div>
<script>
(function () {
${await inline('src/utils/handover.js')}
const TARGET = ${JSON.stringify(target)}
const go = document.getElementById('go')
// Never loop: this page does nothing on the address it points to.
if (new URL(TARGET).host === location.host) return
const clean = location.pathname.replace(/(\\/index)?(\\.html)?\\/?$/, '')
const paths = ${JSON.stringify({ '': home, ...PATHS })}
const url = new URL(Object.hasOwn(paths, clean) ? paths[clean] : '/', TARGET)
url.search = location.search
const arrived = location.hash.startsWith(PARAM) ? location.hash : ''
let carried = arrived
let fragment = ''
let partial = false
try {
  let before
  if (${absorb} && arrived) {
    const result = importInto(localStorage, unpack(arrived))
    before = result.lost
    if (result.status === 'failed') partial = true
    else carried = ''
  }
  const found = collect(localStorage)
  const packed = pack(found, MAX_CHARS, { from: ${JSON.stringify(from)}, absorbed: hasImported(localStorage), lost: before })
  fragment = packed.fragment
  partial = partial || found.skipped.length > 0 || Object.values(packed.lost).some(Boolean)
} catch { /* storage blocked: still move on */ }
go.href = url.href + (fragment || carried || (arrived ? '' : location.hash))
if (!partial) return location.replace(go.href)
document.getElementById('notice').hidden = false
document.getElementById('save').addEventListener('click', () => {
  const all = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (/^(permis_(stats|srs|history|attempts|sessions_meta|wip)|vp-theme)$/.test(key)) all[key] = localStorage.getItem(key)
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(all)], { type: 'application/json' }))
  a.download = 'ma-progression-permis.json'
  a.click()
})
})()
</script>
</body>
</html>
`;
}

/** files: { 'aide.html': '/aide', ... } : file to write -> page it stands for on the new address. */
export async function writeHandover(out, options, files) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  for (const [file, path] of Object.entries(files)) {
    await mkdir(dirname(`${out}/${file}`), { recursive: true });
    await writeFile(`${out}/${file}`, await render({ ...options, path }));
  }
  for (const f of ['favicon.ico', 'apple-touch-icon.png']) await cp(at(`public/${f}`), `${out}/${f}`);
  // Links shared before the move still show a picture.
  await cp(at('public/trois-points/og.jpg'), `${out}/og.jpg`);
}
