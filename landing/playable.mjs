// The scenarios the landing page can play in full: a gesture on a drawing, two questions from
// memory, no note. Used by build.mjs, and by scripts/pages.mjs so that /aide gives the true number.
import { readFileSync } from 'node:fs';
import { OPEN_SCENARIOS, isOpen } from '../site.config.mjs';

const content = JSON.parse(readFileSync(new URL('../content/content.json', import.meta.url), 'utf8'));

export const playableScenarios = (open = OPEN_SCENARIOS) => content.scenarios.filter((s) => {
  const [a, b, c] = s.questions.map((id) => content.questions[id]);
  return isOpen(s.number, open) && a.kind === 'tap' && b.kind === 'recall' && c.kind === 'recall' && ![a, b, c].some((x) => x.note);
}).map((s) => s.number);
