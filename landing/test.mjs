// node landing/build.mjs && node landing/test.mjs [screenshot-folder]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const { OPEN_SCENARIOS, PRODUCT_NAME, TAGLINE } = await import('../site.config.mjs');
const demo = OPEN_SCENARIOS !== 'all';
const { renderPages } = await import('../scripts/pages.mjs');
const { PLAY } = await import('../scripts/redirects.mjs');
const root = fileURLToPath(new URL('dist', import.meta.url));
const shots = process.argv[2];
const types = { '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.js': 'text/javascript', '.png': 'image/png', '.ico': 'image/x-icon' };
// the two text pages and the redirects of the retired trainer, as build-site serves them
const pages = renderPages();
const server = createServer(async (req, res) => {
  const asked = req.url.split(/[?#]/)[0];
  if (/^\/entrainement(\/|$)/.test(asked)) return res.writeHead(302, { location: PLAY }).end();
  const path = asked.replace(/\/$/, '/index.html');
  try {
    const page = pages[path.slice(1) + '.html'];
    const body = page ?? await readFile(root + path);
    res.writeHead(200, { 'content-type': types[page ? '.html' : extname(path)] }).end(body);
  }
  catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();

async function open(width, options = {}) {
  const context = await browser.newContext({ viewport: { width, height: width < 700 ? 844 : 900 }, ...options });
  const page = await context.newPage();
  const errors = [], outside = [];
  let bytes = 0;
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith(url) && !r.url().startsWith('data:')) outside.push(r.url()); });
  page.on('response', async (r) => { try { bytes += (await r.body()).length; } catch { /* redirect */ } });
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return { page, context, errors, outside, bytes: () => bytes };
}
const noOverflow = async (page, where) => {
  const wide = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= w) return [];
    return [...document.querySelectorAll('body *')].filter((n) => !n.closest('.night,.shots') && n.getBoundingClientRect().right > w + 1).slice(0, 5).map((n) => n.tagName + '.' + n.className);
  });
  assert.deepEqual(wide, [], `horizontal overflow ${where}`);
};
const smallTargets = (page) => page.evaluate(() => [...document.querySelectorAll('button, a[href], input, summary, .expected label')]
  .filter((n) => { const r = n.getBoundingClientRect(); return r.width && !n.matches('input[type=checkbox]') && (r.width < 43.5 || r.height < 43.5); })
  .map((n) => `${n.tagName}.${n.className}#${n.id} ${n.dataset.id || ''} ${Math.round(n.getBoundingClientRect().width)}x${Math.round(n.getBoundingClientRect().height)}`));

async function slides(width) {
  const t = await open(width);
  await appScreens(t.page, width);
  await t.context.close();
  return `${width}px one screen at a time`;
}

// Every page asks its own origin for everything, and late fonts never move the text.
async function ownOrigin() {
  for (const path of ['', 'confidentialite', 'aide']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    const asked = [];
    context.on('request', (r) => asked.push(r.url()));
    await page.goto(url + path, { waitUntil: 'networkidle' });
    // to the bottom, for whatever loads late
    for (let y = 0; y < 8000; y += 600) await page.mouse.wheel(0, 600);
    await page.waitForTimeout(400);
    assert.deepEqual(asked.filter((u) => !u.startsWith(url) && !u.startsWith('data:')), [], `/${path}`);
    const own = await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter((f) => f.status === 'loaded').length; });
    assert.ok(own >= 2, `/${path}: ${own} fonts loaded`);
    await context.close();
  }
  for (const path of ['', 'aide']) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await context.route('**/*.woff2', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.goto(url + path, { waitUntil: 'domcontentloaded' });
    const at = () => page.locator(path ? 'h2' : 'h1, .pitch, .ask, #key').evaluateAll((all) => all.map((n) => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round).join(); }));
    await page.waitForTimeout(600);
    const before = await at();
    await page.waitForTimeout(2000);
    assert.deepEqual(await at(), before, `/${path}: late fonts moved the text`);
    await context.close();
  }
  // an old link to the trainer arrives on the playable scenario, and finds it at the top
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(url + 'entrainement/', { waitUntil: 'load' });
    assert.equal(page.url(), url + '#points');
    await page.waitForTimeout(3500);
    const top = await page.locator('#points').evaluate((n) => n.getBoundingClientRect().top);
    assert.ok(Math.abs(top) <= 2, `${width}: the playable scenario is at ${top}px`);
    if (shots) await page.screenshot({ path: `${shots}/from-trainer-${width}.png` });
    await context.close();
  }
  return 'no third party, no font shift, the old trainer address arrives on the scenario';
}

// The key is the page's main action: it and its label show on a first screen, before and after a
// press. The headline takes three lines on a phone, and breaks by meaning where there is room.
async function firstScreen(width, height) {
  const t = await open(width, { viewport: { width, height } });
  await t.page.locator('#car:not(.off):not(.test)').waitFor({ timeout: 9000 });
  await t.page.waitForTimeout(1900);
  const lines = await t.page.locator('h1').evaluate((n) => {
    const range = document.createRange();
    const text = [];
    let top = null;
    for (const node of n.childNodes) {
      if (node.nodeType !== 3) continue;
      for (const m of node.textContent.matchAll(/[^ ]+/g)) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const y = Math.round(range.getClientRects()[0].top);
        if (y !== top) { text.push(m[0]); top = y; } else text[text.length - 1] += ' ' + m[0];
      }
    }
    return text;
  });
  if (width > 700) assert.deepEqual(lines, TAGLINE.replace(' pour ', '\npour ').split('\n'), `${width}: headline lines`);
  else assert.equal(lines.length, 3, `${width}: headline on ${lines.join(' / ')}`);
  for (const when of ['on', 'off']) {
    for (const s of ['.binnacle', '#key', '#keylabel', '.p0', '.p1']) {
      const box = await t.page.locator(s).boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= height - 8, `${width}x${height} key ${when}: ${s} ends at ${box.y + box.height}`);
    }
    await t.page.evaluate(() => document.getElementById('key').click());
    await t.page.waitForTimeout(900);
  }
  // the indicator arrows keep clear of the counter: of its first figure and of « km »
  const [left, first, km, right] = await Promise.all(['.trip .arrow:not(.flip)', '.odo .drum', '.odo .km', '.trip .arrow.flip'].map((s) => t.page.locator(s).first().boundingBox()));
  const room = [first.x - (left.x + left.width), right.x - (km.x + km.width)];
  if (width >= 1100 && width <= 1440) assert.ok(room.every((v) => v >= 8), `${width}x${height}: arrows ${room.map(Math.round)}px from the counter`);
  else assert.ok(room.every((v) => v >= 0), `${width}x${height}: arrows over the counter`);
  // nothing got tiny
  assert.ok((await t.page.locator('#key').boundingBox()).width >= (width > 700 ? 130 : 76));
  if (width > 700) assert.ok((await t.page.locator('.gauge').first().boundingBox()).width >= (width < 1200 ? 160 : 180));
  await noOverflow(t.page, `${width}x${height}`);
  await t.context.close();
  return `${width}x${height} key on the first screen`;
}

// The smallest common phone: the question itself still shows without scrolling.
async function shortPhone() {
  const t = await open(360, { viewport: { width: 360, height: 740 } });
  await t.page.locator('#car:not(.off):not(.test)').waitFor({ timeout: 9000 });
  await t.page.locator('.ask').waitFor({ state: 'visible' });
  await headline(t.page, 740);
  await t.context.close();
  return '360x740 ok';
}

// The headline is the largest title, and the first question is on the first screen.
async function headline(page, height) {
  const sizes = await page.evaluate(() => ({ h1: parseFloat(getComputedStyle(document.querySelector('h1')).fontSize), others: [...document.querySelectorAll('h2, h3')].map((n) => parseFloat(getComputedStyle(n).fontSize)) }));
  assert.equal(await page.textContent('h1'), TAGLINE);
  assert.equal(await page.title(), `${PRODUCT_NAME} · Les questions orales du permis B`);
  assert.ok(sizes.others.every((v) => v < sizes.h1), `h1 ${sizes.h1}px, others up to ${Math.max(...sizes.others)}px`);
  const q = await page.locator('.official').boundingBox();
  assert.ok(q.y + q.height <= height, `first question ends at ${q.y + q.height} of ${height}`);
}

// Lamps, count and sentence must agree every time any of them changes.
const watchLamps = (page) => page.evaluate(() => {
  const count = (c) => document.querySelectorAll('#field li.' + c).length;
  window.lamps = { seen: new Set(), wrong: [] };
  const check = () => {
    const sure = count('s2'), started = count('s1'), none = count('s0');
    const some = started + (started > 1 ? ' entamés' : ' entamé');
    const line = none ? `${some}, ${none} pas encore vus.` : started > 1 ? `Les ${started} autres sont entamés.` : started ? 'Le dernier est entamé.' : 'Tous les scénarios, sans exception.';
    const shown = [+document.getElementById('sure').textContent, document.getElementById('detail').textContent];
    window.lamps.seen.add(sure);
    if (shown[0] !== sure || shown[1] !== line) window.lamps.wrong.push({ sure, started, none, shown });
  };
  new MutationObserver(check).observe(document.querySelector('.hundred'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
});

async function lampsAgree(page) {
  await page.reload({ waitUntil: 'load' });
  await watchLamps(page);
  await page.locator('#field').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.getElementById('summary').textContent !== '');
  const playing = await page.evaluate(() => window.lamps.seen.size);
  assert.ok(playing > 8, `the count climbed through ${playing} values`);
  // drag the slider from end to end
  const bar = await page.locator('#days').boundingBox();
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.mouse.down();
  for (const x of [0.02, 0.2, 0.4, 0.6, 0.8, 0.99, 0.5]) await page.mouse.move(bar.x + bar.width * x, bar.y + bar.height / 2, { steps: 6 });
  await page.mouse.up();
  for (const days of ['3', '12', '45', '21']) {
    await page.locator('#days').fill(days);
    assert.equal(await page.textContent('#summary'), `${await page.textContent('#sure')} solides la veille de l’examen. ${await page.textContent('#detail')}`);
  }
  assert.deepEqual(await page.evaluate(() => window.lamps.wrong), []);
}

// The official question turns into the reworded one; screen readers always have both.
async function turning(page) {
  const real = () => page.evaluate(() => ['qold', 'qnew'].map((id) => document.getElementById(id).textContent.trim()));
  const settled = () => page.waitForFunction(() => !document.querySelector('.morph') && ['#qold', '#qnew', '.plates span', '.answer .why'].every((s) => { let n = document.querySelector(s); for (; n; n = n.parentElement) if (getComputedStyle(n).opacity !== '1') return false; return true; }), null, { timeout: 9000 });
  const before = await real();
  assert.match(before[0], /conditions à respecter/);
  assert.match(before[1], /garée en pente/);
  assert.equal(await page.locator('.morph').getAttribute('aria-hidden'), 'true');
  assert.equal(await page.locator('#qnew').evaluate((n) => getComputedStyle(n).visibility), 'visible');
  await page.locator('#morphbox').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.querySelector('.morph')?.getAnimations({ subtree: true }).length > 10);
  await settled();
  await page.click('#turnagain');
  assert.equal(await page.locator('.morph').count(), 1);
  assert.deepEqual(await real(), before);
  if (shots) {
    const width = page.viewportSize().width;
    for (const ms of [500, 1400, 700, 700]) { await page.waitForTimeout(ms); await page.locator('.sign').screenshot({ path: `${shots}/turning-${width}-${await page.evaluate(() => Math.round(document.querySelector('.morph')?.getAnimations({ subtree: true })[0]?.currentTime || 0))}.png` }); }
  }
  await page.click('#turnagain');
  await settled();
}

// The app screenshots: one at a time at every width, honest text, true proportions.
async function appScreens(page, width) {
  const list = page.locator('#screens');
  assert.equal(await list.locator('img').count(), 5);
  const alts = await list.locator('img').evaluateAll((all) => all.map((i) => i.alt));
  assert.equal(new Set(alts).size, 5);
  assert.ok(alts.every((a) => a.length > 50 && !a.startsWith('Capture')), alts.join(' | '));
  assert.ok(await list.locator('img').evaluateAll((all) => all.every((i) => i.loading === 'lazy')));
  await list.scrollIntoViewIfNeeded();
  // the slides that show inside the rail, and how much of the rail the one at rest fills
  const shown = () => list.evaluate((n) => {
    const r = n.getBoundingClientRect();
    return [...n.children].map((li, i) => { const b = li.getBoundingClientRect(); return { i, part: Math.min(b.right, r.right) - Math.max(b.left, r.left), fill: b.width / r.width }; }).filter((x) => x.part > 0.5);
  });
  const atRest = async (i) => {
    await page.waitForFunction((i) => { const n = document.getElementById('screens'); return Math.abs(n.scrollLeft - (n.children[i].offsetLeft - n.children[0].offsetLeft)) <= 1; }, i);
    const now = await shown();
    assert.deepEqual(now.map((x) => x.i), [i], `${width}: slides in view at ${i} are ${now.map((x) => x.i)}`);
    assert.ok(Math.abs(now[0].fill - 1) < 0.01, `slide fills ${now[0].fill}`);
    await page.waitForFunction((t) => document.getElementById('scount').textContent === t, `${i + 1} sur 5`);
    const img = list.locator('img').nth(i);
    await img.evaluate((n) => n.complete || new Promise((r) => { n.onload = r; }));
    const [w, h] = await img.evaluate((n) => [n.clientWidth, n.clientHeight]);
    assert.ok(Math.abs(w / h - 1320 / 2868) < 0.01, `proportions ${w}x${h}`);
    assert.ok(h <= page.viewportSize().height * 0.72, `the whole phone shows: ${h}px`);
  };
  assert.equal(await list.evaluate((n) => n.tabIndex), 0);
  await atRest(0);
  const still = ['#sprev', '#snext', '#scount', '.facts'];
  const before = await boxes(page, still);
  await list.focus({ preventScroll: true });
  await page.keyboard.press('ArrowRight');
  await atRest(1);
  for (let i = 2; i < 5; i++) { await page.click('#snext'); await atRest(i); }
  assert.ok(await page.locator('#snext').isDisabled());
  for (let i = 3; i >= 0; i--) { await page.click('#sprev'); await atRest(i); }
  same(before, await boxes(page, still), `${width} carousel buttons`);
  // a swipe ends on a slide too
  await list.evaluate((n) => n.scrollBy({ left: n.clientWidth * 0.7, behavior: 'instant' }));
  await atRest(1);
  assert.equal(await page.locator('a[href*="apple.com"]').count(), 0);
  await noOverflow(page, `${width} screens`);
}

// nothing may pretend the app can be had today, and it is said twice only: at the top and in the facts
async function words(page) {
  // the sign-up section has its own words
  const text = await page.evaluate(() => { const b = document.body.cloneNode(true); b.querySelector('#sortie').remove(); return b.textContent; });
  const times = (re) => (text.match(re) || []).length;
  assert.equal(times(demo ? /Les 100 arrivent dans l’app iPhone/g : /Bientôt sur iPhone/g), 1);
  assert.equal(times(/pas encore dans l’App\s+Store/g), 1);
  assert.equal(times(/en cours de fabrication/g), 1);
  assert.doesNotMatch(text, /pas encore sortie|avant sa sortie|arrive bientôt/);
  assert.match(await page.textContent('.shotshead'), /68 pièces en huit vues, dont 54/);
  assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /Télécharg|Disponible|Installe|—|!/);
}

const boxes = (page, selectors) => page.evaluate((list) => Object.fromEntries(list.map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, [r.x + scrollX, r.y + scrollY, r.width, r.height]]; })), selectors);
const same = (a, b, when) => {
  for (const s of Object.keys(a)) assert.ok(a[s].every((v, i) => Math.abs(v - b[s][i]) <= 0.5), `${when}: ${s} moved from ${a[s].map(Math.round)} to ${b[s].map(Math.round)}`);
};

// Pressing a control may change what it says, never where anything is.
async function stillness(width) {
  const t = await open(width);
  const { page } = t;
  await page.locator('#car:not(.off):not(.test)').waitFor({ timeout: 9000 });
  await page.waitForTimeout(1900);
  const hero = ['#key', '#keylabel', '.binnacle', '.odo', 'h1', '.ask', '#points'];
  const turnKey = async (when) => {
    const before = await boxes(page, hero);
    await page.evaluate(() => document.getElementById('key').click());
    for (const ms of [0, 250, 700, 1600, 1200]) { await page.waitForTimeout(ms); same(before, await boxes(page, hero), `${width} ${when}, ${ms}ms`); }
  };
  await turnKey('key off');
  await turnKey('key on');
  await page.click('.lamp[data-id=light_oil]');
  await page.waitForTimeout(700);
  await turnKey('answered, key off');
  await turnKey('answered, key on');
  // touching the drawing, wrong then right
  await page.locator('#stage').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  const drawing = await boxes(page, ['#stage', '#h-points', '.bulbs']);
  await page.evaluate(() => document.querySelector('.zone:not([data-id=coolant])').click());
  same(drawing, await boxes(page, ['#stage', '#h-points', '.bulbs']), `${width} wrong part`);
  await page.evaluate(() => document.querySelector('.zone[data-id=coolant]').click());
  same(drawing, await boxes(page, ['#stage', '#h-points', '.bulbs']), `${width} right part`);
  // the questions said aloud: what follows never comes back up while one scenario runs
  const bottom = () => page.locator('.shots').evaluate((n) => n.getBoundingClientRect().top + scrollY);
  let low = await bottom();
  for (let n = 0; n < 12 && !(await page.locator('.score').count()); n++) {
    await page.locator('#steps > .step:not(.ghost-step) button').evaluate((b) => b.click());
    const now = await bottom();
    assert.ok(now >= low - 0.5, `${width} step ${n}: the next section came up by ${low - now}px`);
    low = now;
  }
  assert.equal(await page.locator('.score').count(), 1);
  // the days going by
  await page.locator('#field').evaluate((n) => n.scrollIntoView({ block: 'center' }));
  await page.waitForFunction(() => document.getElementById('summary').textContent !== '');
  const lamps = ['#replay', '#field', '#sure', '.shots'];
  for (const days of ['3', '45', '21']) {
    await page.locator('#days').fill('21');
    const before = await boxes(page, lamps);
    await page.locator('#days').fill(days);
    same(before, await boxes(page, lamps), `${width} ${days} days`);
    await page.click('#replay');
    for (const ms of [0, 600, 1500, 1200]) { await page.waitForTimeout(ms); same(before, await boxes(page, lamps), `${width} replay ${days} days, ${ms}ms`); }
  }
  assert.deepEqual(t.errors, []);
  await t.context.close();
  return `${width}px nothing moves`;
}

async function journey(width) {
  const t = await open(width);
  const { page } = t;
  await noOverflow(page, width);
  const first = t.bytes();
  assert.ok(first < 600_000, `first load ${first}`);
  // the car starts by itself
  await page.locator('#car:not(.off):not(.test)').waitFor({ timeout: 9000 });
  await page.locator('.ask').waitFor({ state: 'visible' });
  const fold = await page.locator('#hint').boundingBox();
  await headline(page, width < 700 ? 844 : 900);
  if (width === 1440) {
    const tall = await page.evaluate(() => document.documentElement.scrollHeight);
    assert.ok(tall < 6300, `page is ${tall}px tall`); // with the sign-up section and the signature
  }
  if (shots) { await page.waitForTimeout(700); await page.screenshot({ path: `${shots}/fold-${width}.png` }); }
  await page.click('.lamp[data-id=light_brake]');
  assert.match(await page.textContent('#hint'), /frein/);
  await page.click('.lamp[data-id=light_oil]');
  assert.match(await page.textContent('#hint'), /C’est lui/);
  if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: `${shots}/answered-${width}.png` }); }
  assert.deepEqual(await smallTargets(page), [], `small targets ${width}`);
  // the three questions: on a phone the question and the drawing are seen together
  if (width === 390) {
    await page.locator('#steps').evaluate((n) => n.scrollIntoView());
    const box = await page.locator('#stage').boundingBox();
    assert.ok(box.y + box.height <= 844, `drawing ends at ${box.y + box.height}`);
    await page.waitForFunction(() => document.querySelector('#stage img').complete);
    if (shots) await page.screenshot({ path: `${shots}/play-390.png` });
  }
  await page.click('.zone[data-id=coolant]');
  await page.click('.steps .primary');
  for (const n of [0, 1]) {
    await page.click('.steps .primary');
    const boxes = page.locator('.steps input');
    for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).check();
    if (shots && n === 0) await page.locator('#points').screenshot({ path: `${shots}/points-mid-${width}.png` });
    await page.click('.steps .primary');
    await page.click('.steps .primary');
  }
  assert.equal(await page.textContent('.score'), '3 sur 3');
  assert.equal(await page.locator('.bulbs li.on').count(), 3);
  await noOverflow(page, `${width} after play`);
  await appScreens(page, width);
  await words(page);
  // every replay draws another scenario, with its own drawing, among those the site offers
  const seen = [await page.textContent('#num')];
  for (let i = 0; i < 6; i++) {
    await page.click('#train');
    seen.push(await page.textContent('#num'));
    assert.ok((await page.locator('.zone').count()) > 4);
    assert.notEqual(seen.at(-1), seen.at(-2));
  }
  if (demo) assert.deepEqual([...new Set(seen)].sort(), [...OPEN_SCENARIOS].sort());
  else assert.equal(new Set(seen).size, seen.length, seen.join());
  await noOverflow(page, `${width} other scenarios`);
  // one main button at the end
  assert.equal(await page.textContent('.end .primary'), demo ? `Essayer les ${OPEN_SCENARIOS.length} exemples` : 'T’entraîner maintenant');
  assert.match(await page.textContent('#h-end'), /Aucun ne te surprendra\.$/);
  assert.equal(await page.locator('.end .primary, .end .ghost').count(), 1);
  assert.equal(await page.getAttribute('#train', 'href'), '#points');
  assert.equal(await page.locator('a[href="/"], a[href*="entrainement"]').count(), 0);
  // slider
  await page.locator('#days').fill('3');
  assert.ok(+(await page.textContent('#sure')) < 30);
  await page.locator('#days').fill('45');
  assert.equal(await page.textContent('#sure'), '100');
  await page.locator('#days').fill('21');
  await noOverflow(page, `${width} end`);
  await lampsAgree(page);
  await turning(page);
  assert.deepEqual(t.errors, [], `console ${width}`);
  assert.deepEqual(t.outside, [], 'outside requests');
  if (shots) {
    await page.reload({ waitUntil: 'load' });
    for (let y = 0; y < (await page.evaluate(() => document.body.scrollHeight)); y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(90); }
    await page.waitForTimeout(3300);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `${shots}/full-${width}.png`, fullPage: true });
    for (const s of ['hero', 'points', 'reask', 'hundred', 'shots', 'facts', 'end']) await page.locator('.' + s).screenshot({ path: `${shots}/${s}-${width}.png` });
    await page.locator('footer').screenshot({ path: `${shots}/footer-${width}.png` });
  }
  await t.context.close();
  return `${width}px ok, first load ${Math.round(first / 1024)} KB, question ends at ${Math.round(fold.y + fold.height)}px`;
}

async function keyboard() {
  const t = await open(1280, { reducedMotion: 'reduce' });
  const { page } = t;
  const tabTo = async (selector) => {
    for (let i = 0; i < 120; i++) {
      if (await page.evaluate((s) => document.activeElement?.matches(s), selector)) return;
      await page.keyboard.press('Tab');
    }
    assert.fail('cannot reach ' + selector);
  };
  // reduced motion: the final state is there at once
  assert.equal(await page.locator('#car.off').count(), 0);
  assert.equal(await page.locator('.ask').evaluate((n) => getComputedStyle(n).opacity), '1');
  await tabTo('.lamp[data-id=light_oil]'); await page.keyboard.press('Enter');
  assert.match(await page.textContent('#hint'), /un point/);
  await tabTo('#key'); await page.keyboard.press('Enter');
  assert.equal(await page.locator('#car.off').count(), 1);
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#car.off').count(), 0);
  await tabTo('.zone[data-id=coolant]'); await page.keyboard.press('Enter');
  for (let q = 0; q < 2; q++) {
    await page.keyboard.press('Enter'); // next question
    await tabTo('.steps .primary'); await page.keyboard.press('Enter');
    await page.keyboard.press('Space'); // first expected point
    await tabTo('.steps .primary'); await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Enter');
  assert.match(await page.textContent('.score'), /sur 3/);
  // reduced motion: the two questions are both there, nothing turns
  assert.equal(await page.locator('.morph').count(), 0);
  assert.equal(await page.locator('#turnagain').isVisible(), false);
  for (const s of ['#qold', '#qnew']) assert.equal(await page.locator(s).evaluate((n) => getComputedStyle(n).opacity), '1');
  await tabTo('#share'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.getElementById('shared').textContent !== '');
  assert.deepEqual(t.errors, []);
  await t.context.close();
  return 'keyboard and reduced motion ok';
}

// "Me prévenir": every answer the function can give, without any network.
async function signUp() {
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1, locale: 'fr-FR', hasTouch: width < 500, isMobile: width < 500 });
    const page = await context.newPage();
    const sent = [];
    let answer = 200;
    await page.route('**/api/tell', async (route) => { sent.push(route.request().postDataJSON()); await new Promise((r) => setTimeout(r, 150)); await route.fulfill({ status: answer }); });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForTimeout(3000);
    const shot = async (name, what = '#sortie') => { if (shots) await page.locator(what).screenshot({ path: `${shots}/${name}-${width}.png` }); };
    if (shots) await page.screenshot({ path: `${shots}/hero-${width}.png` });
    await page.click('.pitch a');
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'mail', `${width}: the address has the focus`);
    await shot('form');
    for (const box of await page.locator('#tell input:not(.trap), #tell .primary, .chip, .tick, .signup > p a').all()) {
      if (!(await box.isVisible())) continue;
      const r = await box.boundingBox();
      if ((await box.getAttribute('type')) !== 'checkbox') assert.ok(r.height >= 40, `${width}: a ${r.height}px target`);
    }
    for (const id of ['mail', 'exam']) assert.ok(parseFloat(await page.$eval('#' + id, (n) => getComputedStyle(n).fontSize)) >= 16);
    await page.fill('#mail', 'lou@example');
    await page.click('#tell .primary');
    assert.equal(await page.textContent('#heard'), 'Cette adresse semble incomplète.');
    assert.equal(await page.getAttribute('#mail', 'aria-invalid'), 'true');
    assert.equal(sent.length, 0);
    await shot('error-address');
    await page.fill('#mail', 'lou@example.com');
    for (const [status, words, name] of [[429, 'Trop d’essais pour le moment. Réessaie dans une heure.', 'error-429'], [503, 'L’envoi n’a pas fonctionné. Réessaie dans une minute.', 'error-send']]) {
      answer = status;
      await page.click('#tell .primary');
      await page.waitForFunction((w) => document.getElementById('heard').textContent === w, words);
      assert.equal(await page.textContent('#tell .primary'), 'Me prévenir');
      await shot(name);
    }
    answer = 200;
    await page.check('input[value=Android]', { force: true });
    await page.fill('#exam', '2027-03-05');
    await page.check('#beta');
    await page.click('#tell .primary');
    assert.equal(await page.textContent('#tell .primary'), 'Envoi…');
    await page.waitForFunction(() => document.getElementById('tell').hidden);
    assert.equal(await page.textContent('#h-sortie'), 'C’est noté');
    assert.equal(await page.textContent('#heard'), 'Un message partira le jour de la sortie.');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'h-sortie');
    assert.deepEqual(sent.at(-1), { email: 'lou@example.com', phone: ['Android'], exam: '2027-03-05', beta: true, site: '', from: 'top' });
    await shot('success');
    await shot('footer', 'footer');
    await context.close();
  }
  return 'the sign-up form says each answer';
}

async function noScript() {
  const t = await open(390, { javaScriptEnabled: false });
  const { page } = t;
  for (const s of ['.official', '.odo', '.lamps', '.field', '.step >> nth=2', '.facts', '.screens img >> nth=0']) assert.ok(await page.locator(s).isVisible(), s + ' without scripts');
  assert.equal(await page.textContent('#sure'), await page.locator('.field li.s2').count().then(String));
  assert.equal(await page.locator('#key').isVisible(), false);
  for (const s of ['#qold', '#qnew', '.plates', '.answer .why', '#train']) assert.ok(await page.locator(s).isVisible(), s + ' without scripts');
  assert.equal(await page.locator('.morph').count(), 0);
  assert.equal(await page.locator('#turnagain').isVisible(), false);
  assert.equal(await page.locator('#tell').isVisible(), false, 'a form that cannot work is not shown');
  assert.equal(await page.locator('#fine').isVisible(), false);
  assert.ok(await page.locator('#sortie .nojs-note a[href="/aide"]').isVisible());
  await noOverflow(page, 'no script');
  if (shots) await page.screenshot({ path: `${shots}/noscript-390.png` });
  await t.context.close();
  return 'scripts off ok';
}

if (shots) await mkdir(shots, { recursive: true });
try {
  const results = await Promise.all([journey(360), journey(390), journey(768), journey(1440), ownOrigin(), slides(430), shortPhone(), ...[[375, 667], [390, 844], [1024, 768], [1100, 800], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]].map(([w, h]) => firstScreen(w, h)), keyboard(), noScript(), signUp(), ...[360, 390, 768, 1440].map(stillness)]);
  console.log(results.join('\n'));
  assert.ok((await stat(root + '/og.jpg')).size > 10_000);
} finally {
  await browser.close();
  server.close();
}
