/**
 * handover.js : transfer of the learner's progress from the old addresses to the new one.
 * The data travels in the URL fragment (never sent to a server). API keys are never read.
 * No import: scripts/handover-page.mjs and build-site.mjs inline this file.
 */
export const PARAM = '#reprise='
export const MAX_CHARS = 500_000
const DONE = 'permis_handover'

const KEYS = {
  stats: 'permis_stats',
  srs: 'permis_srs',
  history: 'permis_history',
  attempts: 'permis_attempts',
  sessions: 'permis_sessions_meta',
  wip: 'permis_wip',
  theme: 'vp-theme',
}

// ─── Validation: only known fields with the expected types get through ─────
const num = v => typeof v === 'number' && Number.isFinite(v) && v >= 0
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const scenario = v => typeof v === 'string' && /^\d{1,3}$/.test(v)
const ident = v => typeof v === 'string' && /^[\w-]{1,60}$/.test(v)
const point = v => v === 0 || v === 1
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]))
const list = (v, clean) => (Array.isArray(v) ? v.map(clean).filter(Boolean) : null)

const CLEAN = {
  stats: v => obj(v) && ['played', 'totalScore', 'maxScore'].every(k => num(v[k]))
    ? pick(v, ['played', 'totalScore', 'maxScore']) : null,
  srs: v => {
    if (!obj(v)) return null
    return Object.fromEntries(Object.entries(v)
      .filter(([id, e]) => scenario(id) && obj(e) && ['attempts', 'correctStreak', 'interval', 'nextDue'].every(k => num(e[k])))
      .map(([id, e]) => [id, { ...pick(e, ['attempts', 'correctStreak', 'interval', 'nextDue']), mastered: e.mastered === true }]))
  },
  history: v => list(v, e => obj(e) && scenario(e.scenarioId) && num(e.ts) && [e.q1, e.q2, e.q3].every(point) && num(e.total) && e.total <= 3
    ? pick(e, ['scenarioId', 'q1', 'q2', 'q3', 'total', 'ts']) : null),
  attempts: v => {
    const log = obj(v) ? list(v.log, a => {
      if (!obj(a) || !ident(a.id) || !scenario(a.scenarioId) || !num(a.timestamp)) return null
      return {
        ...pick(a, ['id', 'scenarioId', 'timestamp']),
        sessionId: ident(a.sessionId) ? a.sessionId : '',
        totalScore: num(a.totalScore) ? a.totalScore : 0,
        duration: num(a.duration) ? a.duration : 0,
        questions: (list(a.questions, q => obj(q) ? {
          index: num(q.index) ? q.index : 0,
          score: point(q.score) ? q.score : 0,
          type: ident(q.type) ? q.type : '',
          method: ident(q.method) ? q.method : '',
          timeToAnswer: num(q.timeToAnswer) ? q.timeToAnswer : 0,
          userAnswer: typeof q.userAnswer === 'string' ? q.userAnswer.slice(0, 2000) : '',
          aiLabel: ident(q.aiLabel) ? q.aiLabel : null,
        } : null) ?? []).slice(0, 3),
      }
    }) : null
    return log && { log, version: 1 }
  },
  sessions: v => obj(v) && ident(v.currentId) && num(v.lastActivity) ? pick(v, ['currentId', 'lastActivity']) : null,
  wip: v => obj(v) && scenario(v.scenarioId) && num(v.startedAt) && Array.isArray(v.scores) && v.scores.length === 3 &&
    v.scores.every(s => s === null || point(s)) ? pick(v, ['scenarioId', 'scores', 'startedAt']) : null,
  theme: v => (v === 'light' || v === 'dark' ? v : null),
}

function read(store, name) {
  const raw = store.getItem(KEYS[name])
  if (raw === null) return { value: null }
  try {
    const value = CLEAN[name](name === 'theme' ? raw : JSON.parse(raw))
    return { value, bad: value === null }
  } catch {
    return { value: null, bad: true }
  }
}

// ─── Old address: collect and encode ───────────────────────────────────────

/** { data, skipped } where skipped names the unreadable parts. */
export function collect(store) {
  const data = {}
  const skipped = []
  for (const name of Object.keys(KEYS)) {
    const { value, bad } = read(store, name)
    if (bad) skipped.push(name)
    else if (value !== null) data[name] = value
  }
  return { data, skipped }
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64 = text =>
  new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))

/**
 * from: which old address sends this ('worker' or 'pages'). absorbed: it already
 * imported another address, so that one must not be counted twice.
 * { fragment, lost } ; fragment is '' when there is nothing to carry.
 * Too large: first the typed answers go, then the oldest attempts, then the oldest history.
 * Review dates, statistics and theme are always kept.
 */
export function pack({ data, skipped }, max = MAX_CHARS, { from = 'worker', absorbed = false, lost: before } = {}) {
  const lost = { answers: 0, attempts: 0, history: 0, ...before }
  if (!Object.keys(data).length) return { fragment: '', lost }
  const d = { ...data }
  const encode = () => PARAM + toBase64(JSON.stringify({ v: 1, from, absorbed, data: d, lost, skipped }))
  let fragment = encode()

  if (fragment.length > max && d.attempts) {
    d.attempts = {
      version: 1,
      log: d.attempts.log.map(a => ({
        ...a,
        questions: a.questions.map(q => {
          if (q.userAnswer) lost.answers++
          return { ...q, userAnswer: '' }
        }),
      })),
    }
    fragment = encode()
  }
  const trim = (name, get, set) => {
    while (fragment.length > max && d[name] && get().length) {
      const items = get()
      const drop = Math.max(1, Math.ceil(items.length / 8))
      lost[name] += drop
      set(items.slice(drop))
      fragment = encode()
    }
  }
  trim('attempts', () => d.attempts.log, log => { d.attempts = { version: 1, log } })
  trim('history', () => d.history, h => { d.history = h })
  return { fragment, lost }
}

// ─── New address: decode, validate, merge ──────────────────────────────────

export function unpack(hash) {
  if (!hash.startsWith(PARAM) || hash.length > MAX_CHARS * 2) return null
  try {
    const p = JSON.parse(fromBase64(hash.slice(PARAM.length)))
    if (p?.v !== 1 || !obj(p.data)) return null
    const data = {}
    for (const name of Object.keys(KEYS)) {
      const value = p.data[name] === undefined ? null : CLEAN[name](p.data[name])
      if (value !== null) data[name] = value
    }
    const lost = Object.fromEntries(['answers', 'attempts', 'history'].map(k => [k, num(p.lost?.[k]) ? p.lost[k] : 0]))
    const skipped = Array.isArray(p.skipped) ? p.skipped.filter(s => Object.hasOwn(KEYS, s)) : []
    const from = p.from === 'pages' ? 'pages' : 'worker'
    return { data, lost, skipped, from, absorbed: p.absorbed === true }
  } catch {
    return null
  }
}

const union = (a, b, key, time) =>
  [...new Map([...a, ...b].map(e => [key(e), e])).values()].sort((x, y) => time(x) - time(y))

const reviewedAt = e => e.nextDue - e.interval * 3_600_000

/** Union of what is here and what arrives: applying it twice changes nothing more. */
function merge(name, local, incoming) {
  if (local === null) return incoming
  switch (name) {
    case 'srs': {
      const out = { ...local }
      for (const [id, e] of Object.entries(incoming)) {
        if (!out[id] || reviewedAt(e) > reviewedAt(out[id])) out[id] = e
      }
      return out
    }
    // Second argument wins on duplicates. 500 is the app's own history cap.
    case 'history': return union(incoming, local, e => `${e.ts}:${e.scenarioId}`, e => e.ts).slice(-500)
    case 'attempts': return { version: 1, log: union(incoming.log, local.log, a => a.id, a => a.timestamp) }
    case 'sessions': return incoming.lastActivity > local.lastActivity ? incoming : local
    case 'wip': return incoming.startedAt > local.startedAt ? incoming : local
    default: return local
  }
}

// ─── Statistics are counters: what was already counted must not be added again ─

const STATS = ['played', 'totalScore', 'maxScore']
const each = f => Object.fromEntries(STATS.map(k => [k, f(k)]))
const ZERO = each(() => 0)

/** Sessions present both here and in what arrives, counted as statistics. */
function shared(store, data) {
  const count = (mine, theirs, key, total) => {
    const have = new Set(mine.map(key))
    const both = theirs.filter(e => have.has(key(e)))
    return { played: both.length, totalScore: both.reduce((n, e) => n + total(e), 0), maxScore: both.length * 3 }
  }
  const history = count(read(store, 'history').value ?? [], data.history ?? [], e => `${e.ts}:${e.scenarioId}`, e => e.total)
  const attempts = count(read(store, 'attempts').value?.log ?? [], data.attempts?.log ?? [], a => a.id, a => a.totalScore)
  return attempts.played > history.played ? attempts : history
}

/** What this import has to add to the statistics held here. */
function newStats(store, book, { data, from, absorbed }) {
  const seen = book.sources[from]
  let counted = seen?.stats ?? ZERO
  // The pages address may hold the worker's data too: count that data once.
  if (from === 'pages' && absorbed && !seen?.absorbed && book.sources.worker) {
    counted = each(k => counted[k] + book.sources.worker.stats[k])
  }
  if (from === 'worker' && (book.legacy || book.sources.pages?.absorbed)) counted = data.stats
  const both = shared(store, data)
  return each(k => Math.max(0, data.stats[k] - Math.max(counted[k], both[k])))
}

/** What was imported before. A bare timestamp is the first version of this marker. */
function ledger(store) {
  const raw = store.getItem(DONE)
  if (raw === null) return { sources: {} }
  try {
    const value = JSON.parse(raw)
    if (obj(value?.sources)) return value
  } catch { /* first version */ }
  return { sources: {}, legacy: true }
}

/** True once this address has taken progress over from another one. */
export const hasImported = store => store.getItem(DONE) !== null

/** Only what an address recorded since its last import: cleared history stays cleared. */
function since(data, until) {
  if (!until) return data
  const out = { ...data }
  if (out.history) out.history = out.history.filter(e => e.ts > until)
  if (out.attempts) out.attempts = { version: 1, log: out.attempts.log.filter(a => a.timestamp > until) }
  if (out.wip && out.wip.startedAt <= until) delete out.wip
  return out
}

const latest = data => Math.max(0,
  ...(data.history ?? []).map(e => e.ts),
  ...(data.attempts?.log ?? []).map(a => a.timestamp),
  data.wip?.startedAt ?? 0)

/**
 * Safe to run at every visit, from any old address, in any order.
 * Returns { status, lost, skipped } ; 'already' when nothing changed.
 */
export function importInto(store, payload) {
  if (!payload) return { status: 'invalid' }
  const { data, lost, skipped, from = 'worker', absorbed = false } = payload
  if (!Object.keys(data).length) return { status: 'empty', lost, skipped }

  const before = {}
  let changed = false
  const write = (key, value) => {
    const old = store.getItem(key)
    if (old === value) return false
    if (!(key in before)) before[key] = old
    store.setItem(key, value)
    return true
  }
  try {
    const book = ledger(store)
    const seen = book.sources[from]
    const add = data.stats ? newStats(store, book, { data, from, absorbed }) : null
    const stats = add && each(k => (read(store, 'stats').value?.[k] ?? 0) + add[k])
    for (const [name, incoming] of Object.entries(since(data, seen?.until))) {
      if (name === 'stats') continue
      // Nothing to create for a list that is empty once filtered.
      if (seen && (name === 'history' ? !incoming.length : name === 'attempts' && !incoming.log.length)) continue
      const value = merge(name, read(store, name).value, incoming)
      changed = write(KEYS[name], name === 'theme' ? value : JSON.stringify(value)) || changed
    }
    if (stats && (!seen || STATS.some(k => add[k]))) changed = write(KEYS.stats, JSON.stringify(stats)) || changed
    book.sources[from] = {
      stats: each(k => Math.max(data.stats?.[k] ?? 0, seen?.stats?.[k] ?? 0)),
      until: Math.max(latest(data), seen?.until ?? 0),
      absorbed: absorbed || seen?.absorbed === true,
    }
    write(DONE, JSON.stringify(book))
  } catch {
    // Storage full or blocked: put everything back so a later visit can retry.
    for (const [key, raw] of Object.entries(before)) {
      try { raw === null ? store.removeItem(key) : store.setItem(key, raw) } catch { /* nothing to do */ }
    }
    return { status: 'failed', lost, skipped }
  }
  return { status: changed ? 'imported' : 'already', lost, skipped }
}
