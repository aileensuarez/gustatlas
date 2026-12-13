import { uncertainty, type Level } from './series.ts';
import type { ConsensusHour } from './types.ts';

export type Day = {
  date: string; // local calendar day, YYYY-MM-DD
  hours: number;
  tempMin: number | null;
  tempMax: number | null;
  rainMm: number | null;
  gustMax: number | null;
  uncertainHours: number;
};

// "2026-12-10" for the moment `iso` in the given time zone (falls back to UTC for an unknown zone).
export function localDate(iso: string, timeZone: string | null): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timeZone ?? 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function byDay(hours: ConsensusHour[], timeZone: string | null): Day[] {
  const days = new Map<string, Day>();
  for (const hour of hours) {
    const date = localDate(hour.time, timeZone);
    const day = days.get(date) ?? { date, hours: 0, tempMin: null, tempMax: null, rainMm: 0, gustMax: null, uncertainHours: 0 };
    day.hours++;
    const t = hour.temperature_c?.median;
    if (t !== undefined) {
      day.tempMin = day.tempMin === null ? t : Math.min(day.tempMin, t);
      day.tempMax = day.tempMax === null ? t : Math.max(day.tempMax, t);
    }
    day.rainMm = day.rainMm === null || !hour.precipitation_mm ? null : day.rainMm + hour.precipitation_mm.median;
    const g = hour.wind_gust_kmh?.median;
    if (g !== undefined) day.gustMax = day.gustMax === null ? g : Math.max(day.gustMax, g);
    if (uncertainty(hour) === 'high') day.uncertainHours++;
    days.set(date, day);
  }
  return [...days.values()];
}

export type Outlook = {
  nowTemp: number | null;
  tempMin: number | null;
  tempMax: number | null;
  rainMm: number | null;
  gustMax: number | null;
  level: Level;
};

// The next 24 hours of one place, for a card.
export function outlook(hours: ConsensusHour[]): Outlook | null {
  const next = hours.slice(0, 24);
  if (!next.length) return null;
  const temps = next.map(h => h.temperature_c?.median).filter((v): v is number => v !== undefined);
  const gusts = next.map(h => h.wind_gust_kmh?.median).filter((v): v is number => v !== undefined);
  const levels = next.map(uncertainty);
  const high = levels.filter(l => l === 'high').length;
  const medium = levels.filter(l => l === 'medium').length;
  return {
    nowTemp: next[0]!.temperature_c?.median ?? null,
    tempMin: temps.length ? Math.min(...temps) : null,
    tempMax: temps.length ? Math.max(...temps) : null,
    rainMm: next.length === 24 && next.every(h => h.precipitation_mm) ? next.reduce((sum, h) => sum + h.precipitation_mm!.median, 0) : null,
    gustMax: gusts.length ? Math.max(...gusts) : null,
    level: next.length < 24 || levels.includes('limited') ? 'limited' : high >= 3 ? 'high' : high + medium >= 4 ? 'medium' : 'low',
  };
}
