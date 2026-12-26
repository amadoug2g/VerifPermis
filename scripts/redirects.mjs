// The redirects of the three addresses, in Cloudflare's _redirects form. All 302: the web
// trainer can come back, so no browser may remember these for good.
import { mkdir, rm, writeFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { PRODUCT_NAME } from '../site.config.mjs';

/** Where the landing page plays a scenario. */
export const PLAY = '/#points';

const lines = (rules) => rules.map(([from, to]) => `${from} ${to} 302\n`).join('');

/** On the new address: the retired trainer leads to the playable scenario. */
export const SITE_REDIRECTS = lines([
  ['/entrainement', PLAY],
  ['/entrainement/*', PLAY],
]);

/**
 * A former address: everything leads to the new one, the two text pages to themselves.
 * Nothing runs there any more, so what a learner's browser stored stays untouched.
 */
export const formerRedirects = (target) => lines([
  ['/aide', `${target}aide`],
  ['/aide.html', `${target}aide`],
  ['/confidentialite', `${target}confidentialite`],
  ['/confidentialite.html', `${target}confidentialite`],
  // links shared before the move still show a picture
  ['/og.jpg', `${target}og.jpg`],
  ['/trois-points/og.jpg', `${target}og.jpg`],
  ['/*', target],
]);

export async function writeFormer(out, target) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  await writeFile(`${out}/_redirects`, formerRedirects(target));
  // Never served while the rules above apply; a plain link in case they do not.
  await writeFile(`${out}/index.html`, `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${PRODUCT_NAME} (permis B) a changé d’adresse</title></head>
<body style="font-family:sans-serif;text-align:center;padding:48px 20px"><p><a href="${target}">Continuer vers ${PRODUCT_NAME}</a></p></body></html>
`);
  const root = fileURLToPath(new URL('..', import.meta.url));
  for (const f of ['favicon.ico', 'apple-touch-icon.png']) await cp(`${root}public/${f}`, `${out}/${f}`);
}
