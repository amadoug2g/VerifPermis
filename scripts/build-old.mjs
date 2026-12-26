// Builds dist/ for the Worker's address (verif-permis) once the new one answers: redirects
// only. Only deployed from main.
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NEW_ADDRESS } from './addresses.mjs';
import { writeFormer } from './redirects.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const target = (process.env.NEW_ADDRESS || NEW_ADDRESS).replace(/\/?$/, '/');
await writeFormer(resolve(root, process.env.OUT_DIR || 'dist'), target);
console.log(`old address built: redirects to ${target}`);
