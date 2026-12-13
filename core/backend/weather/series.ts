import type { ConsensusHour, Spread } from './types.ts';

// Min, max, median and spread (max - min) of the numbers that exist. Null when there are none.
export function summarize(values: Array<number | null | undefined>): Spread | null {
  const list = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)).sort((a, b) => a - b);
  if (!list.length) return null;
  const mid = list.length >> 1;
  const median = list.length % 2 ? list[mid]! : (list[mid - 1]! + list[mid]!) / 2;
  const min = list[0]!;
  const max = list[list.length - 1]!;
  return { min, max, median, spread: max - min, count: list.length };
}

// "Hours ahead" bucket helper used by lists: the first hour that is not in the past.
export function startOfHour(date: Date): Date {
  const copy = new Date(date);
  copy.setUTCMinutes(0, 0, 0);
  return copy;
}

export type Level = 'low' | 'medium' | 'high' | 'limited';

// Where models disagree enough to matter. Spreads are max - min across the models for one hour.
const LIMITS = { temperature_c: [2, 4], wind_speed_kmh: [8, 15], wind_gust_kmh: [12, 20], precipitation_mm: [0.6, 1.5] } as const;

export function uncertainty(hour: ConsensusHour): Level {
  if (Object.keys(LIMITS).some(key => (hour[key as keyof typeof LIMITS]?.count ?? 0) < 2)) return 'limited';
  let level: Level = 'low';
  for (const [variable, [medium, high]] of Object.entries(LIMITS) as Array<[keyof typeof LIMITS, readonly [number, number]]>) {
    const spread = hour[variable]?.spread ?? 0;
    if (spread >= high) return 'high';
    if (spread >= medium) level = 'medium';
  }
  // Some models drizzle while others stay dry: a borderline call even when the amounts are small.
  const rain = hour.precipitation_mm;
  if (rain && rain.max >= 0.3 && rain.min < 0.05 && level === 'low') level = 'medium';
  return level;
}
