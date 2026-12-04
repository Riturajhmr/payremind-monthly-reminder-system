// Uses calendar dates in UTC for this MVP. Production should calculate local
// calendar dates using the user's IANA timezone (e.g. date-fns-tz/Luxon).
export function nextMonthlyRun(dueDay: number, from: Date): Date {
  const year = from.getUTCFullYear();
  const month = from.getUTCMonth();
  const today = Date.UTC(year, month, from.getUTCDate());
  const candidate = dateForMonth(year, month, dueDay);
  if (candidate.getTime() > today) return candidate;
  return dateForMonth(year, month + 1, dueDay);
}

export function dateForMonth(year: number, month: number, day: number): Date {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay), 0, 0, 0));
}
