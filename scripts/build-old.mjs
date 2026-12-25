// Builds dist/ for the OLD address once the new one answers: / hands the progress over
// to the new trainer, /trois-points/ goes to the new landing page. Only CI on main runs this.
import { mkdir, readFile, rm, writeFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PRODUCT_NAME } from '../site.config.mjs';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const TARGET = (process.env.NEW_ADDRESS || 'https://troispoints.pages.dev/').replace(/\/?$/, '/');
const out = at(process.env.OUT_DIR || 'dist');

const source = await readFile(at('src/utils/handover.js'), 'utf8');
if (/^import /m.test(source)) throw new Error('build-old: handover.js must not import anything');
const library = source.replace(/^export /gm, '');

const page = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${PRODUCT_NAME} a changé d’adresse</title>
<link rel="canonical" href="${TARGET}entrainement/">
<style>body{font:16px/1.5 -apple-system,sans-serif;max-width:480px;margin:0 auto;padding:48px 20px;text-align:center;background:#0d0f18;color:#e6e9f8}a,button{color:#a5b4fc;font:inherit}button{background:none;border:1px solid #353c5e;border-radius:8px;padding:8px 14px;cursor:pointer}</style>
</head>
<body>
<h1>Le site a changé d’adresse</h1>
<p><a id="go" href="${TARGET}entrainement/">Continuer vers la nouvelle adresse</a></p>
<div id="notice" hidden>
<p>Tout ne peut pas être transféré. Garde une copie avant de continuer. Rien n’est effacé ici.</p>
<p><button id="save" type="button">Télécharger ma progression</button></p>
</div>
<script>
(function () {
${library}
const go = document.getElementById('go')
let found
try { found = collect(localStorage) } catch { return location.replace(go.href) }
const { fragment, lost } = pack(found)
go.href += fragment
if (!found.skipped.length && !lost.answers && !lost.attempts && !lost.history) return location.replace(go.href)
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

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await writeFile(`${out}/index.html`, page);
for (const f of ['favicon.ico', 'apple-touch-icon.png']) await cp(at(`public/${f}`), `${out}/${f}`);
await writeFile(`${out}/_redirects`, `/trois-points ${TARGET} 302\n/trois-points/* ${TARGET} 302\n`);
console.log(`old address built: hands over to ${TARGET}`);
