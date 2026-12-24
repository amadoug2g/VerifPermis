// Renders every scene to out/<scene>.png (plus a debug overlay) and writes scenes.json.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('.', import.meta.url));

const NAMES = ['poste', 'voyants', 'console', 'capot', 'avant', 'arriere', 'cote', 'habitacle'].filter((n) =>
  existsSync(new URL(`./src/${n}.mjs`, import.meta.url)));
const only = process.argv.slice(2);
const scenes = [];
for (const name of NAMES) scenes.push(await import(`./src/${name}.mjs`));

mkdirSync(`${root}out`, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 1500 } });
const shot = async (svg, path) => {
  await page.setContent(`<!doctype html><style>html,body{margin:0;background:#0E1013}svg{display:block}</style>${svg}`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path });
};

const parts = [];
for (const [i, name] of NAMES.entries()) {
  const scene = scenes[i];
  parts.push(...scene.parts);
  if (only.length && !only.includes(name)) continue;
  const svg = scene.draw();
  await shot(svg, `${root}out/${name}.png`);
  const box = ([x, y, w, h], corner, label, dash) =>
    `<rect x="${x * 1200}" y="${y * 1500}" width="${w * 1200}" height="${h * 1500}" rx="${(corner * Math.min(w * 1200, h * 1500)) / 2}" fill="#30D158" fill-opacity=".10" stroke="#30D158" stroke-width="3"${dash ? ' stroke-dasharray="10 8"' : ''}/>` +
    `<text x="${x * 1200 + (w * 1200) / 2}" y="${y * 1500 + (h * 1500) / 2}" font-family="Inter" font-size="22" font-weight="700" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke">${label}</text>`;
  const overlay = scene.parts
    .map((p) => box(p.frame, p.corner, p.id, false) + (p.mirrors ? box(p.mirrors, p.corner, `${p.id} (miroir)`, true) : ''))
    .join('');
  await shot(svg.replace(/<\/svg>$/, `${overlay}</svg>`), `${root}out/debug-${name}.png`);
}
await browser.close();
writeFileSync(`${root}scenes.json`, `${JSON.stringify(parts, null, 2)}\n`);
