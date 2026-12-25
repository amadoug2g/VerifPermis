// Compares grading models on tests/llm/cases.json (expected verdicts fixed before any call).
// Needs CLOUDFLARE_API_TOKEN with the "Workers AI" permission; CLOUDFLARE_ACCOUNT_ID is optional.
// Uses the same 10,000 free neurons a day as the live site: it stops before --budget.
//   node tests/llm/compare.mjs --probe                        one call per configuration
//   node tests/llm/compare.mjs --configs=live,llama --budget=3000 [--cases=file.json]
//   node tests/llm/compare.mjs --mock                         no network, checks the script
// One "RESULT {json}" line per call, then a summary per configuration.
import { readFileSync } from 'node:fs'
import { buildMessages, parseVerdict, extractText } from '../../server/evaluate.js'
import { GRADING_CONTEXT } from '../../server/grading-context.js'
import { SCENARIOS } from '../../src/data/scenarios.js'

const LLAMA = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const OSS = '@cf/openai/gpt-oss-120b'
const GEMMA = '@cf/google/gemma-4-26b-a4b-it'
// Neurons per million tokens [input, output], Cloudflare pricing page, December 2026.
const PRICE = { [LLAMA]: [26668, 204805], [OSS]: [31818, 68182], [GEMMA]: [9091, 27273] }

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

const CONFIGS = {
  live: { model: LLAMA, messages: oldMessages, extra: { max_tokens: 256 } },
  llama: { model: LLAMA, messages: buildMessages, extra: { max_tokens: 256 } },
  oss: { model: OSS, messages: buildMessages, extra: { max_tokens: 1024, reasoning: { effort: 'low' } } },
  gemma: { model: GEMMA, messages: buildMessages, extra: { max_tokens: 1024, chat_template_kwargs: { enable_thinking: false } } },
}

const option = (name, fallback) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback
const probe = process.argv.includes('--probe')
const mock = process.argv.includes('--mock')
const budget = Number(option('budget', 5000))
const names = option('configs', Object.keys(CONFIGS).join(',')).split(',')
const all = JSON.parse(readFileSync(option('cases', new URL('cases.json', import.meta.url)), 'utf8'))
const cases = probe ? all.slice(0, 1) : all

async function api(path, init = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    ...init,
    signal: AbortSignal.timeout(60_000),
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`, 'Content-Type': 'application/json' },
  })
  const data = await res.json()
  if (!res.ok) throw new Error(`HTTP ${res.status} ${JSON.stringify(data.errors ?? data.error)}`)
  return { data, headers: res.headers }
}

let account = process.env.CLOUDFLARE_ACCOUNT_ID
if (!mock && !account) {
  account = (await api('/accounts')).data.result[0].id
  if (process.env.GITHUB_ACTIONS) console.log(`::add-mask::${account}`)
}

async function run(config, messages) {
  if (mock) return { data: { result: { response: '{"score":1,"label":"Correct","comment":"c"}', usage: { prompt_tokens: 500, completion_tokens: 60 } } }, headers: new Headers() }
  return api(`/accounts/${account}/ai/run/${config.model}`, { method: 'POST', body: JSON.stringify({ messages, ...config.extra }) })
}

let spent = 0
let stopped = false
async function one(name, i) {
  const config = CONFIGS[name]
  const c = cases[i]
  const [id, n] = c.q.split('-')
  const s = SCENARIOS.find(x => x.id === id)
  const p = { question: s[`q${n}`], officialAnswer: s[`a${n}`], userAnswer: c.text, context: GRADING_CONTEXT[id][n - 1], requiredCount: s[`requiredCount${n}`] ?? null }
  const out = { config: name, i }
  const start = Date.now()
  try {
    const { data, headers } = await run(config, config.messages(p))
    out.ms = Date.now() - start
    const result = data.result
    const usage = result.usage ?? {}
    out.usage = usage
    // Neurons as reported by the API when it does, else from the token counts.
    const reported = Number(usage.neurons ?? headers.get('cf-ai-neurons') ?? NaN)
    out.reported = Number.isFinite(reported)
    const price = PRICE[config.model]
    out.neurons = out.reported ? reported : ((usage.prompt_tokens ?? 2000) * price[0] + (usage.completion_tokens ?? config.extra.max_tokens) * price[1]) / 1e6
    spent += out.neurons
    const text = extractText(result)
    const verdict = parseVerdict(text)
    out.label = verdict?.label ?? null
    out.comment = verdict?.comment
    out.text = verdict ? undefined : text.slice(0, 600)
    out.score = /"score"\s*:\s*(\d)/.exec(text)?.[1]
    if (probe) {
      console.log(`${name} result keys: ${Object.keys(result).join(' ')}; neuron headers: ${[...headers.keys()].filter(k => /neuron|^cf-ai/.test(k)).join(' ') || 'none'}`)
      console.log(JSON.stringify(result).slice(0, 900))
    }
  } catch (err) {
    out.ms = Date.now() - start
    out.error = err.message.slice(0, 300)
  }
  console.log(`RESULT ${JSON.stringify(out)}`)
  return out
}

for (const name of names) {
  const results = []
  let next = 0
  let errors = 0
  // Four calls in flight; each keeps a margin of a few corrections under the budget.
  await Promise.all(Array.from({ length: probe ? 1 : 4 }, async () => {
    while (next < cases.length && errors < 4) {
      if (spent > budget - 250) { stopped = true; return }
      const r = await one(name, next++)
      if (r.error) errors++
      results.push(r)
    }
  }))
  const ok = results.filter(r => !r.error)
  const ms = ok.map(r => r.ms).sort((a, b) => a - b)
  const count = (want, f) => ok.filter(r => cases[r.i].expected === want && f(r)).length
  const isCorrect = r => r.label === 'Correct'
  console.log(`SUMMARY ${name}: ${ok.length}/${cases.length} answered, errors ${results.length - ok.length}, invalid ${ok.filter(r => !r.label).length}; ` +
    `false Correct wrong ${count('Incorrect', isCorrect)}, incomplete ${count('Partiel', isCorrect)}; refused ${count('Correct', r => r.label && !isCorrect(r))}; ` +
    `ms median ${ms[ms.length >> 1]} worst ${ms.at(-1)}; neurons/correction ${(ok.reduce((a, r) => a + r.neurons, 0) / (ok.length || 1)).toFixed(1)}`)
}
console.log(`neurons used: ${spent.toFixed(0)} of ${budget}${stopped ? ' (STOPPED at the budget)' : ''}`)
