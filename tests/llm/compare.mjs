// Compares grading models on tests/llm/cases.json (expected verdicts fixed before any call).
// Needs CLOUDFLARE_API_TOKEN with the "Workers AI" permission; CLOUDFLARE_ACCOUNT_ID is optional.
// Uses the same 10,000 free neurons a day as the live site: it stops before BUDGET.
//   node tests/llm/compare.mjs              previous production prompt, all models
//   node tests/llm/compare.mjs --shipped MODEL   current server prompt, one model
//   node tests/llm/compare.mjs --mock       no network, checks the script itself
import { readFileSync } from 'node:fs'
import { buildMessages, parseVerdict, extractText, MODEL } from '../../server/evaluate.js'
import { SCENARIOS } from '../../src/data/scenarios.js'

const BUDGET = Number(process.env.BUDGET || 5000)
// Neurons per million tokens [input, output], Cloudflare pricing page, December 2026.
const MODELS = {
  [MODEL]: { price: [26668, 204805], extra: { max_tokens: 256 } },
  '@cf/openai/gpt-oss-120b': { price: [31818, 68182], extra: { max_tokens: 1024, reasoning_effort: 'low' } },
  '@cf/google/gemma-4-26b-a4b-it': { price: [9091, 27273], extra: { max_tokens: 1024, chat_template_kwargs: { enable_thinking: false } } },
}

// The prompt of worker.js before the hardening: the baseline.
function buildEvalPrompt({ question, officialAnswer, userAnswer, context, requiredCount = null }) {
  const countRule = requiredCount
    ? `\nCONSIGNE DE QUANTITÉ : La question demande exactement ${requiredCount} élément(s). ` +
      `Si le candidat en fournit ${requiredCount} qui sont corrects (même parmi plusieurs possibles), ` +
      `c'est score 1 "Correct". Ne jamais pénaliser pour ne pas avoir listé les autres options.\n`
    : ''

  return `Question posée au candidat :
"${question}"

Réponse officielle attendue :
"${officialAnswer}"
${context ? `\nContexte pédagogique : ${context}\n` : ''}${countRule}
Réponse du candidat :
"${userAnswer}"

Évalue si la réponse est correcte. Réponds UNIQUEMENT en JSON valide :
{"score": 1, "label": "Correct", "comment": "..."}
ou
{"score": 0, "label": "Partiel", "comment": "..."}
ou
{"score": 0, "label": "Incorrect", "comment": "..."}

Règles :
- score 1 si le fond est juste (même si formulation imparfaite)
- label "Partiel" si réponse incomplète mais pas fausse
- comment : 1-2 phrases en français, pédagogiques et bienveillants
- RÈGLE ABSOLUE : si label = "Correct", le comment ne doit pas contenir "mais", "cependant" ni suggestion de compléter`
}

const oldMessages = (p) => [
  { role: 'system', content: 'Tu es un examinateur bienveillant du permis de conduire français. Tu réponds UNIQUEMENT en JSON valide, sans texte avant ou après.' },
  { role: 'user', content: buildEvalPrompt(p) },
]

const args = process.argv.slice(2)
const mock = args.includes('--mock')
const shipped = args.includes('--shipped')
const names = args.filter(a => a.startsWith('@'))
const models = names.length ? names : Object.keys(MODELS)
const cases = JSON.parse(readFileSync(new URL('cases.json', import.meta.url), 'utf8'))

async function api(path, init = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`HTTP ${res.status} ${JSON.stringify(data.errors ?? data.error)}`)
  return data
}
const account = mock ? '' : process.env.CLOUDFLARE_ACCOUNT_ID || (await api('/accounts')).result[0].id

async function run(model, messages) {
  if (mock) return { choices: [{ message: { content: '{"score":1,"label":"Correct","comment":"c"}' } }], usage: { prompt_tokens: 500, completion_tokens: 60 } }
  return api(`/accounts/${account}/ai/v1/chat/completions`, {
    method: 'POST', body: JSON.stringify({ model, messages, ...MODELS[model].extra }),
  })
}

let spent = 0
for (const model of models) {
  const r = { done: 0, falseCorrectWrong: 0, falseCorrectPartial: 0, refused: 0, exact: 0, invalid: 0, errors: 0, neurons: 0, ms: [], misses: [] }
  for (const c of cases) {
    const [id, n] = c.q.split('-')
    const s = SCENARIOS.find(x => x.id === id)
    const p = { question: s[`q${n}`], officialAnswer: s[`a${n}`], userAnswer: c.text, context: s[`explain${n}`], requiredCount: s[`requiredCount${n}`] ?? null }
    const worst = (2000 * MODELS[model].price[0] + MODELS[model].extra.max_tokens * MODELS[model].price[1]) / 1e6
    if (spent + worst > BUDGET) break
    let data
    const start = Date.now()
    try { data = await run(model, shipped ? buildMessages(p) : oldMessages(p)) } catch (err) {
      r.errors++
      console.log(`${model} ${c.q}: ${err.message.slice(0, 200)}`)
      if (r.errors >= 3) break
      continue
    }
    r.ms.push(Date.now() - start)
    const cost = (data.usage.prompt_tokens * MODELS[model].price[0] + data.usage.completion_tokens * MODELS[model].price[1]) / 1e6
    spent += cost
    r.neurons += cost
    r.done++
    const verdict = parseVerdict(extractText(data))
    if (!verdict) { r.invalid++; continue }
    if (verdict.label === c.expected) r.exact++
    else r.misses.push(`${c.q} [${c.kind}] expected ${c.expected}, got ${verdict.label}: ${c.text.slice(0, 80)}`)
    if (verdict.label === 'Correct' && c.expected === 'Incorrect') r.falseCorrectWrong++
    if (verdict.label === 'Correct' && c.expected === 'Partiel') r.falseCorrectPartial++
    if (verdict.label !== 'Correct' && c.expected === 'Correct') r.refused++
  }
  r.ms.sort((a, b) => a - b)
  const total = (e) => cases.filter(c => c.expected === e).length
  console.log(`\n${model} (${shipped ? 'current' : 'previous'} prompt), ${r.done}/${cases.length} cases
  false Correct on wrong: ${r.falseCorrectWrong}/${total('Incorrect')}, on incomplete: ${r.falseCorrectPartial}/${total('Partiel')}
  right answers refused: ${r.refused}/${total('Correct')}; exact label: ${r.exact}/${r.done}
  invalid JSON: ${r.invalid}; errors: ${r.errors}
  latency ms: median ${r.ms[r.ms.length >> 1] ?? '-'}, worst ${r.ms.at(-1) ?? '-'}
  neurons per correction: ${r.done ? (r.neurons / r.done).toFixed(1) : '-'}`)
  r.misses.forEach(m => console.log('  ' + m))
}
console.log(`\nneurons used: ${spent.toFixed(0)} of ${BUDGET}`)
