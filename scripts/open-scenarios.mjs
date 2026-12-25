// Vite plugin: the built trainer only holds the scenarios the site offers (site.config.mjs).
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OPEN_SCENARIOS, isOpen } from '../site.config.mjs';

const FILE = fileURLToPath(new URL('../src/data/scenarios.js', import.meta.url));
const TAIL = 'export function getScenarioById';

export function openScenarios(setting = OPEN_SCENARIOS) {
  return {
    name: 'open-scenarios',
    enforce: 'pre',
    // Unit tests read the whole bank.
    apply: (_, { mode }) => mode !== 'test',
    async load(id) {
      if (setting === 'all' || id.split('?')[0] !== FILE) return null;
      const { SCENARIOS } = await import(pathToFileURL(FILE).href);
      const open = SCENARIOS.filter((s) => isOpen(s.id, setting));
      if (open.length !== setting.length) throw new Error(`open-scenarios: unknown number in ${setting.join(', ')}`);
      const source = await readFile(FILE, 'utf8');
      if (!source.includes(TAIL)) throw new Error('open-scenarios: scenarios.js changed shape');
      return `export const SCENARIOS = ${JSON.stringify(open)}\n\n${source.slice(source.indexOf(TAIL))}`;
    },
  };
}
