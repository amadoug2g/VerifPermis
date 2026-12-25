export const PER_MINUTE = 8
export const PER_DAY = 60

/** Pure decision: the state of one visitor and the time give the new state. */
export function hit(state, now) {
  const day = Math.floor(now / 86_400_000)
  const minute = Math.floor(now / 60_000)
  const s = state?.day === day ? { ...state } : { day, count: 0, minute, inMinute: 0 }
  if (s.minute !== minute) { s.minute = minute; s.inMinute = 0 }
  if (s.count >= PER_DAY) return { ok: false, scope: 'day', state: s }
  if (s.inMinute >= PER_MINUTE) return { ok: false, scope: 'minute', state: s }
  s.count += 1
  s.inMinute += 1
  return { ok: true, state: s }
}
