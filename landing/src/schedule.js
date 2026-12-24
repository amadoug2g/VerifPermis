// The app's review schedule (ios/Core/Sources/TroisPointsCore/ReviewScheduler.swift), ported as is.
// Used by build.mjs for the static field and inlined in the page for the slider.
function simulate(scenarios, days, perDay) {
  const intervals = [0, 1, 3, 7, 16, 35];
  const exam = days, cards = {}, played = {}, frames = [];
  // A fixed shuffle, so that ties are broken the same way every time.
  let seed = 7;
  const rank = scenarios.map(() => (seed = (seed * 16807) % 2147483647));
  const credit = (id) => { const c = cards[id]; return !c ? 0 : c.good.length >= 2 ? 1 : c.good.length ? 0.5 : 0; };
  const share = (s) => s.reduce((sum, id) => sum + credit(id), 0) / s.length;
  const cap = (due, today) => (exam > today ? Math.min(due, Math.max(today, exam - 1)) : due);
  const right = (id, today) => {
    const c = cards[id] || (cards[id] = { box: 0, due: today, good: [] });
    if (c.good[c.good.length - 1] !== today) {
      c.good = [...c.good, today].slice(-2);
      c.box = Math.min(c.box + 1, intervals.length - 1);
    }
    c.due = cap(today + intervals[c.box], today);
  };
  for (let day = 0; day < days; day++) {
    for (const [id, c] of Object.entries(cards)) {
      if (c.good[c.good.length - 1] !== day && cap(c.due, day) <= day) right(id, day);
    }
    for (let n = 0; n < perDay; n++) {
      let best = -1, key = null;
      scenarios.forEach((s, i) => {
        const k = [played[i] ? 1 : 0, share(s), rank[i]];
        if (k[1] === 1 && k[0]) return;
        if (!key || k[0] < key[0] || (k[0] === key[0] && (k[1] < key[1] || (k[1] === key[1] && k[2] < key[2])))) { best = i; key = k; }
      });
      if (best < 0) break;
      played[best] = true;
      scenarios[best].forEach((id) => right(id, day));
    }
    // 0: nothing yet, 1: started, 2: all three answers right on two different days.
    frames.push(scenarios.map((s) => { const v = share(s); return v === 1 ? 2 : v > 0 ? 1 : 0; }));
  }
  return frames;
}
