import { sessionDate } from './sessions';
import type { F1Data, QualifyingResult } from './types';

/**
 * Provisional starting grid: the qualifying classification of the next race, from
 * the moment it is published until the race starts. Jolpica does not know the grid
 * penalties before the race, hence "provisional".
 */
export function startingGrid(data: F1Data, now: Date): QualifyingResult[] {
  const start = sessionDate(data.next);
  return start && now < start ? data.qualifyingResults : [];
}

/** Lap time ("1:33.893" or "59.123") in milliseconds. */
export function lapTime(time: string | undefined): number | undefined {
  const match = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(time?.trim() ?? '');
  if (!match) return undefined;
  return Math.round((Number(match[1] ?? 0) * 60 + Number(match[2])) * 1000);
}

/**
 * Time shown next to a driver on the grid: the pole time for the pole sitter, the gap
 * to it for the other Q3 drivers, and the best time of the last session reached for
 * the drivers knocked out in Q1 or Q2 (a gap would compare laps of different sessions).
 */
export function gridTime(result: QualifyingResult, pole: QualifyingResult): string | undefined {
  const best = result.Q3 || result.Q2 || result.Q1 || undefined;
  if (result === pole || !result.Q3) return best;
  const gap = (lapTime(result.Q3) ?? NaN) - (lapTime(pole.Q3) ?? NaN);
  return gap >= 0 ? `+${(gap / 1000).toFixed(3)}` : best;
}
