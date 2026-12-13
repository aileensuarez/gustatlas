import type { Level } from '../../../../core/backend/weather/series.ts';
import { uncertainty } from '../../../../core/backend/weather/series.ts';
import type { ConsensusHour } from '../../../../core/backend/weather/types.ts';
import { lightOk, type Light } from './daylight.ts';

export type Rules = {
  maxWindKmh: number;
  maxGustKmh: number;
  maxPrecipMm: number; // rain per hour you will put up with
  tempMinC: number;
  tempMaxC: number;
  preferredTempC: number;
  maxCloudPct: number | null;
  light: Light;
};

export type Limit = 'wind' | 'gusts' | 'rain' | 'temperature' | 'cloud' | 'light' | 'coverage';
export type HourScore = { time: string; score: number; limit: Limit | null; level: Level };

// 1 up to `ideal`, falling in a straight line to 0 at `limit`.
const ramp = (value: number, ideal: number, limit: number) => (value <= ideal ? 1 : value >= limit ? 0 : 1 - (value - ideal) / (limit - ideal));

// 0 to 100 for one hour. The weakest factor counts most, so one bad thing (a gale) can't be averaged away.
export function scoreHour(hour: ConsensusHour, rules: Rules, place: { latitude: number; longitude: number }): HourScore {
  const level = uncertainty(hour);
  if (level === 'limited' || (rules.maxCloudPct !== null && (hour.cloud_cover_pct?.count ?? 0) < 2)) {
    return { time: hour.time, score: 0, limit: 'coverage', level: 'limited' };
  }
  if (!lightOk(rules.light, new Date(hour.time), place.latitude, place.longitude)) return { time: hour.time, score: 0, limit: 'light', level };

  const factors: Array<[Limit, number]> = [];
  const wind = hour.wind_speed_kmh?.max;
  const gust = hour.wind_gust_kmh?.max;
  const t = hour.temperature_c?.median;
  const rainMedian = hour.precipitation_mm?.median;
  const rainWorst = hour.precipitation_mm?.max;
  const cloud = hour.cloud_cover_pct?.max;
  // Explicit limits are eligibility rules. Use the highest model wind, gust, rain
  // and cloud values so a more severe forecast cannot be hidden by the median.
  if (wind !== undefined && wind > rules.maxWindKmh) return { time: hour.time, score: 0, limit: 'wind', level };
  if (gust !== undefined && gust > rules.maxGustKmh) return { time: hour.time, score: 0, limit: 'gusts', level };
  if (rainWorst !== undefined && (rules.maxPrecipMm === 0 ? rainWorst >= 0.05 : rainWorst > rules.maxPrecipMm)) {
    return { time: hour.time, score: 0, limit: 'rain', level };
  }
  if (t !== undefined && (t < rules.tempMinC || t > rules.tempMaxC)) return { time: hour.time, score: 0, limit: 'temperature', level };
  if (cloud !== undefined && rules.maxCloudPct !== null && cloud > rules.maxCloudPct) return { time: hour.time, score: 0, limit: 'cloud', level };
  if (wind !== undefined) factors.push(['wind', ramp(wind, rules.maxWindKmh * 0.5, rules.maxWindKmh)]);
  if (gust !== undefined) factors.push(['gusts', ramp(gust, rules.maxGustKmh * 0.5, rules.maxGustKmh)]);
  if (rainMedian !== undefined && rainWorst !== undefined) {
    // Lean on the middle model but let the wettest one count: that is the borderline-rain risk.
    const blended = 0.6 * rainMedian + 0.4 * rainWorst;
    factors.push(['rain', rules.maxPrecipMm <= 0 ? (blended < 0.05 ? 1 : 0) : ramp(blended, 0, rules.maxPrecipMm)]);
  }
  if (t !== undefined) {
    const reach = Math.max(rules.preferredTempC - rules.tempMinC, rules.tempMaxC - rules.preferredTempC, 1);
    factors.push(['temperature', 1 - 0.4 * (Math.abs(t - rules.preferredTempC) / reach)]);
  }
  if (rules.maxCloudPct !== null && cloud !== undefined) factors.push(['cloud', ramp(cloud, rules.maxCloudPct * 0.6, rules.maxCloudPct)]);
  if (!factors.length) return { time: hour.time, score: 0, limit: null, level };

  const worst = factors.reduce((a, b) => (b[1] < a[1] ? b : a));
  const mean = factors.reduce((sum, [, v]) => sum + v, 0) / factors.length;
  const penalty = level === 'high' ? 12 : level === 'medium' ? 5 : 0;
  const score = Math.max(0, Math.round(100 * (0.7 * worst[1] + 0.3 * mean) - penalty));
  return { time: hour.time, score, limit: worst[1] < 0.7 ? worst[0] : null, level };
}

export type Window = { start: string; end: string; hours: number; score: number; level: Level; limit: Limit | null };

export type Search = { minScore: number; minHours: number; top: number };

// Runs of consecutive good hours, best first. `end` is when the last good hour finishes.
export function findWindows(scores: HourScore[], { minScore, minHours, top }: Search): Window[] {
  const windows: Window[] = [];
  let run: HourScore[] = [];
  const close = () => {
    if (run.length >= minHours) {
      const limits = run.map(h => h.limit).filter((l): l is Limit => l !== null);
      const counts = new Map<Limit, number>();
      for (const l of limits) counts.set(l, (counts.get(l) ?? 0) + 1);
      const limit = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const levels = run.map(h => h.level);
      windows.push({
        start: run[0]!.time, end: new Date(Date.parse(run[run.length - 1]!.time) + 3_600_000).toISOString(), hours: run.length,
        score: Math.round(run.reduce((s, h) => s + h.score, 0) / run.length),
        level: levels.includes('high') ? 'high' : levels.includes('medium') ? 'medium' : 'low', limit,
      });
    }
    run = [];
  };
  for (const hour of scores) {
    const last = run[run.length - 1];
    if (hour.score < minScore || (last && Date.parse(hour.time) - Date.parse(last.time) !== 3_600_000)) close();
    if (hour.score >= minScore) run.push(hour);
  }
  close();
  return windows.sort((a, b) => b.score - a.score || a.start.localeCompare(b.start)).slice(0, top);
}
