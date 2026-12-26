// node landing/build.mjs  ->  landing/dist/ (index.html, img/, og.jpg)
// Text and zones come from content/content.json and scenes/scenes.json, so the page cannot drift from the app.
// Images are converted with the Chromium that Playwright already brings.
import { createRequire } from 'node:module';
import { cp, readFile, writeFile, mkdir, rm, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { BASE_URL } from './base.mjs';
import { FONTS, fontHead } from './fonts.mjs';
import { PRODUCT_NAME, TAGLINE, OPEN_SCENARIOS } from '../site.config.mjs';
import { playableScenarios } from './playable.mjs';
import { signature } from './signature.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => readFile(here(p), 'utf8');

const content = JSON.parse(await read('../content/content.json'));
const parts = JSON.parse(await read('../scenes/scenes.json'));
const [template, css, js, scheduleJs] = await Promise.all(['src/index.html', 'src/style.css', 'src/main.js', 'src/schedule.js'].map(read));
const simulate = new Function(scheduleJs + '; return simulate;')();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// French typography: no line may start with a punctuation mark or a closing quote.
const typo = (s) => s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (%|km\b|jours\b)/g, '$1\u00a0$2');
const q = (id) => content.questions[id];
const scenario = (n) => content.scenarios.find((s) => s.number === n).questions;
const names = Object.fromEntries(parts.map((p) => [p.id, p.name]));

/* ---------- warning lamps (ISO 2575 glyphs, same paths as scenes/src/voyants.mjs) ---------- */
const voyants = await read('../scenes/src/voyants.mjs');
const ICONS = new Function('return ' + voyants.match(/const ICONS = (\{[\s\S]*?\n\});/)[1])();
const LAMPS = [['light_battery', 'red'], ['light_highbeam', 'beam'], ['light_belt', 'red'], ['light_brake', 'red'], ['light_tpms', 'amber'], ['light_temp', 'red'], ['light_door', 'red'], ['light_oil', 'red'], ['light_rearfog', 'amber']];
const lamps = LAMPS.map(([id, c]) => {
  const { s, a } = ICONS[id];
  const look = parts.find((p) => p.id === id).look;
  return `<button type="button" class="lamp" data-id="${id}" data-c="${c}" aria-label="${esc(look)}"><svg viewBox="-52 -46 104 90" aria-hidden="true">${s ? `<path d="${s}"/>` : ''}${a ? `<path class="solid" d="${a}"/>` : ''}</svg></button>`;
}).join('');

/* ---------- the two dials, built like the ones in scenes/poste.png: chrome bezel, deep face, light from above.
   Two layers, so that the needle passes under the figures and never hides the zero. ---------- */
function gauge(key, labels, unit) {
  const P = (r, deg) => [100 + r * Math.sin((deg * Math.PI) / 180), 100 - r * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ');
  const id = (n) => n + '-' + key;
  const grad = (tag, name, attrs, stops) => `<${tag} id="${id(name)}" ${attrs}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</${tag}>`;
  let face = `<svg class="face" viewBox="0 0 200 200"><defs>${
    grad('linearGradient', 'bezel', 'x1="0" y1="0" x2=".8" y2="1"', [[0, '#eef2fa'], [0.22, '#8e98ab'], [0.5, '#333a47'], [0.78, '#1b1f27'], [1, '#6f7a8f']])}${
    grad('linearGradient', 'lip', 'x1="0" y1="0" x2=".8" y2="1"', [[0, '#05060a'], [0.6, '#12151c'], [1, '#596275']])}${
    grad('radialGradient', 'dial', 'cx=".4" cy=".28" r=".85"', [[0, '#2b3649'], [0.45, '#151c29'], [1, '#080b11']])}</defs>` +
    `<circle cx="100" cy="100" r="99" fill="url(#${id('bezel')})"/><circle cx="100" cy="100" r="92.5" fill="url(#${id('lip')})"/><circle cx="100" cy="100" r="89" fill="url(#${id('dial')})"/>` +
    `<circle cx="100" cy="100" r="83" fill="none" stroke="#8ea2c8" stroke-opacity=".22"/>`;
  const n = (labels.length - 1) * 4;
  for (let i = 0; i <= n; i++) {
    const a = -135 + (270 * i) / n, major = i % 4 === 0;
    face += `<path${major ? '' : ' class="minor"'} d="M${P(83, a)}L${P(major ? 71 : 77, a)}" stroke="${major ? '#f5f6f7' : '#8792a8'}" stroke-width="${major ? 3 : 1.4}"/>`;
  }
  let figures = '<svg class="figures" viewBox="0 0 200 200">';
  labels.forEach((t, i) => { const [x, y] = P(55, -135 + (270 * i) / (labels.length - 1)).split(' '); figures += `<text x="${x}" y="${+y + 4.5}">${t}</text>`; });
  figures += `<text class="unit" x="100" y="${unit.length > 6 ? 162 : 144}">${unit}</text></svg>`;
  return { face: face + '</svg>', figures };
}
const gauges = { speed: gauge('speed', [0, 40, 80, 120, 160, 200], 'km/h'), revs: gauge('revs', [0, 1, 2, 3, 4, 5, 6], '×1000 tr/min') };

/* ---------- odometer: 048515, the last two drums are light, as on a real counter ---------- */
const digits = '048515';
const odo = [...digits].map((d, i) => `<span class="drum${i > 3 ? ' tail' : ''}" data-v="${d}" style="--d:${d}" aria-hidden="true"><span>${'0123456789'.split('').map((n) => `<b>${n}</b>`).join('')}</span></span>`).join('');

/* ---------- images ---------- */
await rm(here('dist'), { recursive: true, force: true });
await mkdir(here('dist/img'), { recursive: true });
await cp(here('fonts'), here('dist/fonts'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
const dataUrl = async (path) => `data:image/${path.endsWith('.webp') ? 'webp' : 'png'};base64,` + (await readFile(path)).toString('base64');
async function convert(source, name, widths) {
  const out = await page.evaluate(async ({ src, widths }) => {
    const img = new Image(); img.src = src; await img.decode();
    return widths.map((w) => {
      const c = document.createElement('canvas');
      c.width = Math.min(w, img.naturalWidth); c.height = Math.round((c.width * img.naturalHeight) / img.naturalWidth);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
      return { w: c.width, h: c.height, data: c.toDataURL('image/webp', 0.82).split(',')[1] };
    });
  }, { src: await dataUrl(source), widths });
  await Promise.all(out.map((o, i) => writeFile(here(`dist/img/${name}-${widths[i]}.webp`), Buffer.from(o.data, 'base64'))));
  return out;
}
const VIEWS = [
  ['avant', 'La face avant', 'Feux, balais, plaque.', 'Voiture rouge vue de face.'],
  ['cote', 'Le flanc', 'Pneus, carburant, sécurité enfant.', 'Portière ouverte avec la plaque de pression, puis roue et trappe à carburant.'],
  ['capot', 'Sous le capot', 'Les niveaux, et où les compléter.', 'Compartiment moteur vu de dessus avec ses réservoirs et la batterie.'],
  ['habitacle', 'L’habitacle', 'Ce qui doit être à bord.', 'Intérieur avec siège, gilet, triangle, papiers et éthylotest.'],
  ['console', 'La planche centrale', 'Désembuer, ventiler, prévenir.', 'Boutons de détresse et de dégivrage, molettes, airbag passager.'],
  ['voyants', 'Les voyants', 'Ce que le tableau de bord signale.', 'Les voyants du combiné, allumés.'],
  ['poste', 'Le poste de conduite', 'Les commandes autour du volant.', 'Volant, commodos, compteurs et réglage des feux.'],
  ['arriere', 'La face arrière', 'Ce que voit celui qui te suit.', 'Voiture rouge vue de dos, feux allumés.'],
];
const img = (id, alt, sizes) => `<img src="img/${id}-600.webp" srcset="img/${id}-600.webp 600w, img/${id}-1200.webp 1200w" sizes="${sizes}" width="1200" height="1500" loading="lazy" decoding="async" alt="${esc(alt)}">`;


/* ---------- the playable scenarios: 12 first, then others with a gesture, two memory questions and no note ---------- */
const playable = playableScenarios();
const FIRST = '12';
// The page's own examples: the hero asks scenario 15, the full example is 12.
for (const n of [FIRST, '15']) if (!playable.includes(n)) throw new Error('scenario ' + n + ' must be open and playable');
// The page holds the text of the open scenarios only; elsewhere questions are just numbers.
const ids = [...new Set(content.scenarios.flatMap((s) => s.questions))];
const rule = (x) => (x.need ? `Il en faut ${['zéro', 'un', 'deux', 'trois', 'quatre'][x.need]} pour le point.` : x.points.length === 1 ? 'Un seul point attendu.' : x.points.every((p) => p.required) ? 'Il faut tout dire pour le point.' : 'Pour le point, il faut dire tout ce qui est obligatoire.');
const bank = {};
for (const n of playable) for (const id of scenario(n)) {
  const x = q(id);
  bank[ids.indexOf(id)] = x.kind === 'tap'
    ? { ask: typo(x.ask), why: typo(x.why), scene: x.scene, targets: x.targets }
    : { ask: typo(x.ask), why: typo(x.why), points: x.points.map((p) => ({ text: typo(p.text), required: p.required })), need: x.need, rule: rule(x) };
}
const zonesOf = (scene) => parts.filter((p) => p.scene === scene).flatMap((p) => [p.frame, p.mirrors].filter(Boolean).map((frame) => {
  const [x, y, w, h] = frame.map((v) => (v * 100).toFixed(2) + '%');
  return `<button type="button" class="zone" data-id="${p.id}" style="left:${x};top:min(${y}, 100% - 44px);width:${w};height:${h};border-radius:${p.corner >= 1 ? '50%' : Math.round(p.corner * 40) + 'px'}" aria-label="${esc(p.look)}"></button>`;
})).join('');
const scenes = Object.fromEntries([...new Set(playable.map((n) => q(scenario(n)[0]).scene))].map((id) => {
  const [, title, , alt] = VIEWS.find((v) => v[0] === id);
  return [id, { alt: title + '. ' + alt, zones: zonesOf(id) }];
}));
const [g, ...rest] = scenario(FIRST).map(q);
// Only the views the page can show: those of the playable scenarios, and the rear for the ending.
for (const id of new Set([...Object.keys(scenes), 'arriere'])) await convert(here(`../scenes/out/${id}.png`), id, [600, 1200]);
const KINDS = ['La sécurité routière', 'Les premiers secours'];
const stage = img(g.scene, scenes[g.scene].alt, '(max-width: 900px) 92vw, 640px') + scenes[g.scene].zones;
const steps = `<div class="step"><p class="kind">Le geste</p><h3>${esc(g.ask)}</h3><p class="how">${esc(g.why)}</p></div>` +
  rest.map((x, i) => `<div class="step"><p class="kind">${KINDS[i]}</p><h3>${esc(x.ask)}</h3><p class="rule">${rule(x)}</p><ul class="expected">${x.points.map((p) => `<li><label><span>${esc(p.text)}${!p.required && !x.need ? ' <small>Pas obligatoire pour le point</small>' : ''}</span></label></li>`).join('')}</ul><p class="why-line">${esc(x.why)}</p></div>`).join('');

/* ---------- the hundred ---------- */
const scenarios = content.scenarios.map((s) => s.questions);
const last = simulate(scenarios, 21, 2).at(-1);
const count = (v) => last.filter((x) => x === v).length;
const field = content.scenarios.map((s, i) => `<li class="s${last[i]}">${s.number}</li>`).join('');

/* ---------- app screenshots, in file name order (the section is left out if there are none) ----------
   landing/img/app-N-*.webp are copies of the app's own captures in ios/Captures (660 px wide). */
const SCREENS = {
  home: ['Lance le compteur.', 'La jauge montre les progrès et ce qui reste à revoir.', 'Écran d’accueil : une jauge « Prêt à 65 % », le compteur arrêté sur 048501 et les boutons Lancer le compteur, Réviser 32 questions, Les 100 scénarios.'],
  tap: ['Touche la bonne pièce.', 'Elle est quelque part sur le dessin. Le premier essai compte.', 'Scénario 01, le geste : « Montrez la commande de réglage de hauteur des feux », au-dessus du dessin du poste de conduite.'],
  'tap-right': ['Comprends à quoi elle sert.', 'Son nom et son utilité, en quelques mots.', 'Réponse juste, « Oui, un point » : un panneau explique le réglage de hauteur des feux, la commande est entourée sur le dessin.'],
  'recall-compare': ['Compare ta réponse.', 'La réponse officielle s’affiche. Coche les points cités.', 'Question de sécurité routière : la réponse écrite, le point attendu coché, la réponse officielle et le bouton Valider.'],
  hundred: ['Suis les 100 scénarios.', 'Plus un scénario est solide, plus sa lampe brille. Touche un numéro pour le lire.', 'Les scénarios 00 à 99 en lampes vertes plus ou moins vives, avec le choix d’une plage de numéros.'],
};
let shots = [];
try { shots = (await readdir(here('img'))).filter((f) => /^app-.*\.webp$/.test(f)).sort(); } catch { /* none yet */ }
let appshots = '';
if (shots.length) {
  const list = [];
  for (const f of shots) {
    const name = f.replace('.webp', ''), key = name.replace(/^app-\d+-/, '');
    if (!SCREENS[key]) throw new Error('no caption for ' + f);
    const [title, line, alt] = SCREENS[key];
    const [small, large] = await convert(here('img/' + f), name, [360, 660]);
    list.push(`<li><figure><div class="phone"><img src="img/${name}-360.webp" srcset="img/${name}-360.webp ${small.w}w, img/${name}-660.webp ${large.w}w" sizes="(min-width: 1100px) 240px, 300px" width="${large.w}" height="${large.h}" loading="lazy" decoding="async" alt="${esc(alt)}"></div><figcaption><h3>${title}</h3><p>${line}</p></figcaption></figure></li>`);
  }
  appshots = `<section class="shots" aria-labelledby="h-shots">
  <div class="shotshead">
    <h2 id="h-shots">Un scénario sur iPhone.</h2>
    <p>Du compteur aux 100 lampes, avec une progression d’exemple. La voiture est dessinée&nbsp;: ${parts.length} pièces en huit vues, dont ${new Set(Object.values(content.questions).filter((x) => x.kind === 'tap').flatMap((x) => x.targets)).size} à savoir montrer.</p>
  </div>
  <ol class="screens" id="screens" tabindex="0" aria-label="${list.length} écrans de l’app, flèches gauche et droite pour défiler">${list.join('')}</ol>
  <div class="shotsnav js-only" id="shotsnav">
    <button type="button" class="round" id="sprev" aria-label="Écran précédent"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <p id="scount" aria-live="polite">1 sur ${list.length}</p>
    <button type="button" class="round" id="snext" aria-label="Écran suivant"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
  </div>
</section>`;
}

/* ---------- page ---------- */
const hero = q(scenario('15')[0]);
const data = {
  hero: { target: hero.targets[0], why: typo(hero.why) },
  names, name: PRODUCT_NAME, scenarios: scenarios.map((s) => s.map((id) => ids.indexOf(id))), playable, bank, scenes, first: FIRST, numbers: content.scenarios.map((s) => s.number),
};
// What the page promises depends on how much the site offers. On the web there is this page
// only: the number is that of the scenarios it can play.
const demo = OPEN_SCENARIOS !== 'all', n = playable.length;
const copy = demo ? {
  train: `Essayer les ${n} exemples`,
  offer: `Essaie ici ${n} scénarios d’exemple. <a href="#sortie">Les 100 arrivent dans l’app iPhone</a>.`,
  anywhere: `${n} scénarios d’exemple sur cette page, sur Android aussi.`,
  search: `${PRODUCT_NAME}, pour les questions orales du permis B. Tourne la clé, essaie ${n} scénarios d’exemple et découvre comment l’app iPhone fait apprendre les 100.`,
  description: `Au permis B, les deux derniers chiffres du compteur choisissent tes trois questions. Essaie ${n} scénarios d’exemple dans ton navigateur.`,
  ogdescription: `${TAGLINE} ${n} scénarios à essayer ici, les 100 dans l’app iPhone.`,
  card: `${n} scénarios à essayer ici.<br>Les 100 arrivent sur iPhone.`,
} : {
  train: 'T’entraîner maintenant',
  offer: 'Entraîne-toi gratuitement. <a href="#sortie">Bientôt sur iPhone</a>.',
  anywhere: `${n} scénarios à jouer sur cette page, sur Android aussi.`,
  search: `${PRODUCT_NAME}, pour s’entraîner gratuitement aux questions orales du permis B. Tourne la clé, joue un vrai scénario et découvre comment apprendre les 100 avant l’examen.`,
  description: `Au permis B, les deux derniers chiffres du compteur choisissent tes trois questions. Joue ${n} scénarios gratuitement dans ton navigateur.`,
  ogdescription: `${TAGLINE} ${n} scénarios à jouer gratuitement dans ton navigateur.`,
  card: `${n} scénarios à jouer,<br>gratuitement, dans ton navigateur.`,
};
// The slogan is one sentence; where there is room for two lines, it breaks before « pour ».
const headline = esc(TAGLINE).replace(' pour ', ' <br>pour ');
const fill = {
  name: esc(PRODUCT_NAME), title: esc(`${PRODUCT_NAME} · Les questions orales du permis B`), tagline: headline, train: copy.train, fonts: fontHead('fonts/'), offer: copy.offer, anywhere: copy.anywhere,
  search: esc(copy.search), description: esc(copy.description), ogdescription: esc(copy.ogdescription),
  'face:speed': gauges.speed.face, 'figures:speed': gauges.speed.figures, 'face:revs': gauges.revs.face, 'figures:revs': gauges.revs.figures, lamps, odo, stage, steps, field, appshots, base: BASE_URL,
  sure: count(2), detail: count(0) ? `${count(1)} entamés, ${count(0)} pas encore vus.` : `Les ${count(1)} autres sont entamés.`,
  rear: img('arriere', 'La voiture vue de dos, feux allumés, dans la nuit.', '(max-width: 700px) 110vw, 860px'),
};
let html = template.replace(/<!--([a-z]+(?::[\w-]+)*)-->/g, (all, key) => {
  if (key in fill) return fill[key];
  const m = key.match(/^q:([\w-]+):(\w+)$/);
  if (m) return m[2] === 'why' ? esc(q(m[1])[m[2]]) : `«\u00a0${esc(q(m[1])[m[2]]).replace(/(\S+-(?:il|tu|t-il))/g, '<span class="nw">$1</span>')}\u00a0»`;
  throw new Error('unknown placeholder ' + key);
});
html = html.replace(/>[^<]+</g, typo);
const minCss = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/\n+/g, '\n');
const script = scheduleJs + js.replace('/*__DATA__*/null', () => JSON.stringify(data).replace(/</g, '\\u003c'));
// The signature goes in last, so that nothing above can touch a byte of it.
html = html.replace('/*__CSS__*/', () => minCss).replace('/*__JS__*/', () => script).replace('<signature-kit></signature-kit>', () => signature());
await writeFile(here('dist/index.html'), html);

/* ---------- the share image ---------- */
const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const rearUrl = await dataUrl(here('../scenes/out/arriere.png'));
const ogLamps = ['light_oil', 'light_temp', 'light_battery'].map((id) => `<svg viewBox="-52 -46 104 90" width="64" fill="none" stroke="#FF453A" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[id].s}"/>${ICONS[id].a ? `<path d="${ICONS[id].a}" fill="#FF453A" stroke="none"/>` : ''}</svg>`).join('');
// The sharing card is drawn with the same fonts, read from the repository.
const faces = await Promise.all(FONTS.map(async ([family, weight, file]) => `@font-face{font-family:"${family}";font-weight:${weight};src:url(data:font/woff2;base64,${(await readFile(here('fonts/' + file))).toString('base64')})}`));
await og.setContent(`<!DOCTYPE html><meta charset="utf-8"><style>${faces.join('')}</style>
<style>body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0E1013;color:#F5F6F7;font-family:B612,sans-serif;position:relative}
img{position:absolute;right:-70px;top:-135px;width:680px;-webkit-mask-image:radial-gradient(60% 50% at 50% 56%,#000 62%,transparent)}
div{position:absolute;left:72px;top:72px;width:560px}p{margin:0}h1{font-size:88px;margin:56px 0 24px;letter-spacing:-2px;line-height:1}
.s{font-size:30px;line-height:1.4;color:#A9B0BA}.t{color:#F5F6F7;text-wrap:balance;margin-bottom:22px}.l{display:flex;gap:28px;filter:drop-shadow(0 0 8px #FF453A99)}</style>
<img src="${rearUrl}"><div><p class="l">${ogLamps}</p><h1>${esc(PRODUCT_NAME)}</h1><p class="s t">${headline}</p><p class="s">${copy.card}</p></div>`, { waitUntil: 'load' });
await og.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]));
await og.screenshot({ path: here('dist/og.jpg'), type: 'jpeg', quality: 88 });
await browser.close();

console.log('dist/index.html', Math.round(Buffer.byteLength(html) / 1024) + ' KB', shots.length ? `, ${shots.length} app screenshots` : '');
