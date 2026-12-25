/**
 * demo-progress.test.js : a learner who has progress on scenarios the site no longer offers.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../src/data/scenarios.js', async (load) => {
  const { SCENARIOS } = await load()
  return { SCENARIOS: SCENARIOS.filter((s) => ['01', '12', '15'].includes(s.id)) }
})

const { SCENARIOS } = await import('../src/data/scenarios.js')
const { storage, resumable } = await import('../src/utils/storage.js')
const { QuizEngine } = await import('../src/core/QuizEngine.js')
const { collect, pack, unpack, importInto } = await import('../src/utils/handover.js')

const fakeStorage = () => {
  const map = new Map()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) }
}
const seen = (nextDue) => ({ attempts: 2, correctStreak: 0, interval: 1, nextDue, mastered: false })
const now = Date.now()

beforeEach(() => {
  vi.stubGlobal('localStorage', fakeStorage())
  localStorage.setItem('permis_srs', JSON.stringify({ 47: seen(1), 12: seen(now + 1e9) }))
  localStorage.setItem('permis_history', JSON.stringify([{ scenarioId: '47', q1: 1, q2: 1, q3: 0, total: 2, ts: now - 1000 }]))
  localStorage.setItem('permis_wip', JSON.stringify({ scenarioId: '47', scores: [1, null, null], startedAt: now - 1000 }))
})

describe('progress on closed scenarios', () => {
  it('never comes out of the counter, even when overdue', () => {
    const engine = new QuizEngine()
    for (let i = 0; i < 50; i++) expect(['01', '12', '15']).toContain(engine.roll().id)
    expect(JSON.parse(localStorage.getItem('permis_srs'))['47']).toBeDefined()
  })

  it('keeps its statistics', () => {
    expect(storage.getAnalytics().byScenario['47'].attempts).toBe(1)
    expect(storage.getHistory()).toHaveLength(1)
  })

  it('is not resumed, and stays stored', () => {
    expect(resumable(storage.getWIP(), SCENARIOS)).toBeNull()
    expect(storage.getWIP().scenarioId).toBe('47')
  })

  it('resumes an open one, unless it is old or empty', () => {
    const wip = { scenarioId: '12', scores: [1, null, null], startedAt: now }
    expect(resumable(wip, SCENARIOS)).toBe(wip)
    expect(resumable({ ...wip, startedAt: now - 2 * 86_400_000 }, SCENARIOS)).toBeNull()
    expect(resumable({ ...wip, scores: [null, null, null] }, SCENARIOS)).toBeNull()
  })

  it('still comes over from the old address', () => {
    const payload = unpack(pack(collect(localStorage)).fragment)
    const target = fakeStorage()
    expect(importInto(target, payload).status).toBe('imported')
    expect(JSON.parse(target.getItem('permis_srs'))['47']).toBeDefined()
    expect(JSON.parse(target.getItem('permis_wip')).scenarioId).toBe('47')
  })
})
