import type { Unit } from '../content/schema';

const pad = (n: number) => String(n).padStart(2, '0');

/** The local calendar day, as YYYY-MM-DD. */
export function localDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function previousDay(day: string): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return localDay(new Date(y, m - 1, d - 1));
}

/**
 * Consecutive days played, ending today. If today hasn't been played yet,
 * yesterday's streak still counts, so it doesn't vanish in the morning.
 */
export function streak(days: string[], today: string): number {
  const played = new Set(days);
  let day = played.has(today) ? today : previousDay(today);
  let count = 0;
  while (played.has(day)) {
    count++;
    day = previousDay(day);
  }
  return count;
}

export function isUnitUnlocked(units: Unit[], doneIds: Set<string>, unitId: string): boolean {
  const i = units.findIndex((u) => u.id === unitId);
  if (i < 0) return false;
  if (i === 0) return true;
  return doneIds.has(units[i - 1]!.id);
}
