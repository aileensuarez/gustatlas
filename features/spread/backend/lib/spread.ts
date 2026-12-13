import { uncertainty, type Level } from '../../../../core/backend/weather/series.ts';
import type { ConsensusHour } from '../../../../core/backend/weather/types.ts';

export type SpreadRow = {
  time: string;
  level: Level;
  temperature: { min: number; max: number; spread: number } | null;
  gust: { min: number; max: number; spread: number } | null;
  rain: { min: number; max: number; spread: number } | null;
  models: number;
};

const pick = (s: { min: number; max: number; spread: number } | null) => (s ? { min: s.min, max: s.max, spread: s.spread } : null);

export function spreadRows(hours: ConsensusHour[]): SpreadRow[] {
  return hours.map(h => ({
    time: h.time, level: uncertainty(h), models: h.models,
    temperature: pick(h.temperature_c), gust: pick(h.wind_gust_kmh), rain: pick(h.precipitation_mm),
  }));
}

const rank: Record<Level, number> = { limited: -1, low: 0, medium: 1, high: 2 };

// The hours where the models disagree most, worst first. Hours where they agree are never listed.
export function mostUncertain(rows: SpreadRow[], count: number): SpreadRow[] {
  const size = (r: SpreadRow) => (r.temperature?.spread ?? 0) / 4 + (r.gust?.spread ?? 0) / 20 + (r.rain?.spread ?? 0) / 1.5;
  return rows.filter(r => r.level === 'medium' || r.level === 'high').sort((a, b) => rank[b.level] - rank[a.level] || size(b) - size(a)).slice(0, count);
}
