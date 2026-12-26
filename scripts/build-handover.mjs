// Builds dist-handover/ for the former Pages project (troispoints.pages.dev): redirects only.
// Only ci.yml deploys it, after the new address passed its check.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEW_ADDRESS } from './addresses.mjs';
import { writeFormer } from './redirects.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const target = (process.env.NEW_ADDRESS || NEW_ADDRESS).replace(/\/?$/, '/');
await writeFormer(resolve(root, process.env.OUT_DIR || 'dist-handover'), target);
console.log(`former Pages address built: redirects to ${target}`);
