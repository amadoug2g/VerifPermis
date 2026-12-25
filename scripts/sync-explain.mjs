// The trainer's explanations are the reviewed ones of content/content.json: `why`, then `note`.
//   node scripts/sync-explain.mjs    rewrites the explain fields of src/data/scenarios.js
// tests/scenarios.test.js fails while the two differ.
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const content = JSON.parse(readFileSync(new URL('../content/content.json', import.meta.url), 'utf8'))
const byNumber = new Map(content.scenarios.map((s) => [s.number, s.questions]))

/** The explanation of question `n` (1 to 3) of the scenario numbered `number`. */
export function explanation(number, n) {
  const q = content.questions[byNumber.get(number)[n - 1]]
  return q.note ? `${q.why} ${q.note}` : q.why
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('../src/data/scenarios.js', import.meta.url)
  const out = readFileSync(file, 'utf8').replace(/^( *)(\{"id":.*\})(,?)$/gm, (_, indent, json, comma) => {
    const scenario = JSON.parse(json)
    for (const n of [1, 2, 3]) scenario[`explain${n}`] = explanation(scenario.id, n)
    return indent + JSON.stringify(scenario) + comma
  })
  writeFileSync(file, out)
}
