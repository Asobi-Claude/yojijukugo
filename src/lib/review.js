const DAY = 86400000;
const INTERVALS = [1, 3, 7, 21];

export function markRead(log, id, now) {
  if (log[id]) return { ...log };
  return { ...log, [id]: { readAt: now, stage: 0, due: now + INTERVALS[0] * DAY } };
}

export function dueWords(log, now) {
  return Object.entries(log)
    .filter(([, e]) => e.due !== null && e.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id);
}

export function answer(entry, remembered, now) {
  if (!remembered) return { ...entry, stage: 0, due: now + INTERVALS[0] * DAY };
  const stage = entry.stage + 1;
  return { ...entry, stage, due: stage >= INTERVALS.length ? null : now + INTERVALS[stage] * DAY };
}
