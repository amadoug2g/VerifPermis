// The maker's signature: landing/kit/signature.html is the kit as it is shared between projects.
// Never edit that file; the only differences on this site are the three below.
import { readFileSync } from 'node:fs';

export const CHANGES = [
  ["PROJECT='two-sofas'", "PROJECT='100-verifs'"],
  ['--accent:#ffbe73', '--accent:#ffd21f'],
  ['aria-label="Signed acé. See my other projects"', 'aria-label="Signé acé. Voir mes autres projets"'],
];

export const signature = () => CHANGES.reduce((kit, [from, to]) => {
  if (kit.split(from).length !== 2) throw new Error(`signature kit: expected exactly one ${from}`);
  return kit.replace(from, () => to);
}, readFileSync(new URL('kit/signature.html', import.meta.url), 'utf8'));
