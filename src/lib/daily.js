const DAY_MS = 86400000;

export function pickDaily(daily, date) {
  if (!daily.length) return null;
  const n = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
  return daily[((n % daily.length) + daily.length) % daily.length];
}
