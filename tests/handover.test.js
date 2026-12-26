import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { collect, pack, unpack, importInto, PARAM, MAX_CHARS } from '../src/utils/handover.js'
import { rewriteLanding } from '../scripts/rewrite-landing.mjs'

function store(init = {}, failOn = null) {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
  return {
    getItem: k => m.get(k) ?? null,
    setItem: (k, v) => { if (k === failOn) throw new Error('quota'); m.set(k, String(v)) },
    removeItem: k => m.delete(k),
    dump: () => Object.fromEntries(m),
  }
}
const json = (s, k) => JSON.parse(s.getItem(k))
const carry = (from, to, max) => importInto(to, unpack(pack(collect(from), max).fragment))

const srs = (nextDue) => ({ attempts: 1, correctStreak: 0, interval: 1, nextDue, mastered: false })
const hist = (ts) => ({ scenarioId: '01', q1: 1, q2: 0, q3: 1, total: 2, ts })
const attempt = (i, text = 'é'.repeat(200)) => ({
  id: `att_${i}_01`, scenarioId: '01', sessionId: 'ses_1', timestamp: i, totalScore: 2, duration: 9,
  questions: [0, 1, 2].map(index => ({ index, score: 1, type: 'VI', method: 'ai_eval', timeToAnswer: 1, userAnswer: text, aiLabel: 'Correct' })),
})
const OLD = {
  permis_stats: { played: 2, totalScore: 4, maxScore: 6 },
  permis_srs: { '01': srs(10_000_000), '02': srs(20_000_000) },
  permis_history: [hist(1), hist(2)],
  permis_attempts: { version: 1, log: [attempt(1), attempt(2)] },
  permis_sessions_meta: { currentId: 'ses_1', lastActivity: 5 },
  permis_wip: { scenarioId: '03', scores: [1, null, null], startedAt: 7 },
  'vp-theme': 'light',
  permis_api_key: 'not-to-be-carried',
}

describe('handover', () => {
  it('carries everything to an empty browser, except the API key', () => {
    const to = store()
    const { fragment } = pack(collect(store(OLD)))
    expect(fragment.startsWith(PARAM)).toBe(true)
    expect(Buffer.from(fragment.slice(PARAM.length), 'base64url').toString()).not.toContain('not-to-be-carried')
    expect(importInto(to, unpack(fragment)).status).toBe('imported')
    for (const key of Object.keys(OLD)) {
      if (key === 'permis_api_key') expect(to.getItem(key)).toBeNull()
      else if (key === 'vp-theme') expect(to.getItem(key)).toBe('light')
      else expect(json(to, key)).toEqual(OLD[key])
    }
  })

  it('never overwrites more recent progress, and changes nothing the second time', () => {
    const to = store({
      permis_stats: { played: 1, totalScore: 3, maxScore: 3 },
      permis_srs: { '01': srs(90_000_000), '02': srs(5_000_000) },
      permis_history: [hist(3)],
      permis_sessions_meta: { currentId: 'ses_9', lastActivity: 9 },
      permis_wip: { scenarioId: '09', scores: [0, null, null], startedAt: 99 },
      'vp-theme': 'dark',
    })
    expect(carry(store(OLD), to).status).toBe('imported')
    expect(json(to, 'permis_srs')['01'].nextDue).toBe(90_000_000)
    expect(json(to, 'permis_srs')['02'].nextDue).toBe(20_000_000)
    expect(json(to, 'permis_stats')).toEqual({ played: 3, totalScore: 7, maxScore: 9 })
    expect(json(to, 'permis_history').map(h => h.ts)).toEqual([1, 2, 3])
    expect(json(to, 'permis_sessions_meta').currentId).toBe('ses_9')
    expect(json(to, 'permis_wip').scenarioId).toBe('09')
    expect(to.getItem('vp-theme')).toBe('dark')
    const after = to.dump()
    expect(carry(store(OLD), to).status).toBe('already')
    expect(to.dump()).toEqual(after)
  })

  it('has nothing to carry from an empty browser', () => {
    expect(pack(collect(store())).fragment).toBe('')
  })

  it('skips corrupt parts, says which, and keeps the rest', () => {
    const found = collect(store({ permis_stats: '{broken', permis_srs: OLD.permis_srs, permis_history: '"text"' }))
    expect(found.skipped.sort()).toEqual(['history', 'stats'])
    expect(Object.keys(found.data)).toEqual(['srs'])
  })

  it('rejects a broken or hostile fragment', () => {
    expect(unpack('#reprise=%%%')).toBeNull()
    expect(unpack(PARAM + Buffer.from('{"v":2}').toString('base64url'))).toBeNull()
    expect(importInto(store(), null).status).toBe('invalid')
    const bad = { v: 1, data: { history: [{ ...hist(1), scenarioId: '<img src=x>' }], stats: { played: '<b>' } } }
    const parsed = unpack(PARAM + Buffer.from(JSON.stringify(bad)).toString('base64url'))
    expect(parsed.data).toEqual({ history: [] })
  })

  it('trims very large data, keeping review dates and statistics, and counts what was lost', () => {
    const big = store({ ...OLD, permis_attempts: { version: 1, log: Array.from({ length: 3000 }, (_, i) => attempt(i)) } })
    const { fragment, lost } = pack(collect(big))
    expect(fragment.length).toBeLessThanOrEqual(MAX_CHARS)
    expect(lost.answers).toBe(9000)
    expect(lost.attempts).toBeGreaterThan(0)
    const to = store()
    const result = importInto(to, unpack(fragment))
    expect(result.lost).toEqual(lost)
    expect(json(to, 'permis_srs')).toEqual(OLD.permis_srs)
    expect(json(to, 'permis_stats')).toEqual(OLD.permis_stats)
    expect(json(to, 'permis_history')).toEqual(OLD.permis_history)
    // The newest attempts are the ones kept.
    expect(json(to, 'permis_attempts').log.at(-1).timestamp).toBe(2999)
  })

  it('restores the previous state when storage is full, so it can retry', () => {
    const to = store({ permis_stats: { played: 1, totalScore: 1, maxScore: 3 } }, 'permis_attempts')
    const before = to.dump()
    expect(carry(store(OLD), to).status).toBe('failed')
    expect(to.dump()).toEqual(before)
  })
})

describe('landing page on the new address', () => {
  const html = readFileSync(new URL('../public/trois-points/index.html', import.meta.url), 'utf8')

  it('names the new address, and leads to no other', () => {
    const out = rewriteLanding(html)
    expect(out).toContain('<link rel="canonical" href="https://100verifs.pages.dev/">')
    expect(out).not.toContain('/entrainement')
    expect(out).not.toContain('verif-permis')
  })

  it('fails loudly when the page changed', () => {
    expect(() => rewriteLanding(html.replace('rel="canonical"', 'rel="other"'))).toThrow(/expected 1/)
  })
})
