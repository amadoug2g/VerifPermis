// Refreshes public/trois-points/ from landing/dist/ (run through "npm run build:landing").
// Vite copies public/ into dist/, so the page ships without a browser in CI. Never edit the copy by hand.
import { cp, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const target = here('../public/trois-points');
await rm(target, { recursive: true, force: true });
await cp(here('dist'), target, { recursive: true });
console.log('public/trois-points refreshed');
