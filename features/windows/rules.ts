import type { Rules } from './backend/lib/score.ts';

// The limits a new profile starts from.
export const BLANK_RULES: Rules = { maxWindKmh: 25, maxGustKmh: 40, maxPrecipMm: 0.2, tempMinC: 4, tempMaxC: 24, preferredTempC: 14, maxCloudPct: null, light: 'day' };

const LIGHT = ['day', 'night', 'any'] as const;

// Reads scoring rules from a query string or a form. Anything left out keeps its value from `base`.
// Returns the rules, or a short message saying what is wrong.
export function readRules(input: Record<string, unknown>, base: Rules): Rules | string {
  const field = (name: string): string | undefined => {
    const v = input[name];
    return typeof v === 'string' && v.trim() !== '' ? v.trim().replace(',', '.') : undefined;
  };
  const number = (name: string, label: string, min: number, max: number, fallback: number): number | string => {
    const raw = field(name);
    if (raw === undefined) return fallback;
    const value = Number(raw);
    return Number.isFinite(value) && value >= min && value <= max ? value : `${label} must be a number from ${min} to ${max}.`;
  };
  const wind = number('wind', 'Max wind', 1, 150, base.maxWindKmh);
  const gust = number('gust', 'Max gusts', 1, 250, base.maxGustKmh);
  const rain = number('rain', 'Rain tolerance', 0, 20, base.maxPrecipMm);
  const tmin = number('tmin', 'Lowest temperature', -50, 50, base.tempMinC);
  const tmax = number('tmax', 'Highest temperature', -50, 60, base.tempMaxC);
  const tpref = number('tpref', 'Preferred temperature', -50, 60, base.preferredTempC);
  const cloud = field('cloud') === undefined ? (base.maxCloudPct ?? -1) : number('cloud', 'Max cloud cover', 0, 100, 100);
  for (const v of [wind, gust, rain, tmin, tmax, tpref, cloud]) if (typeof v === 'string') return v;
  const light = field('light') ?? base.light;
  if (!(LIGHT as readonly string[]).includes(light)) return 'Light must be day, night or any.';
  const rules: Rules = {
    maxWindKmh: wind as number, maxGustKmh: gust as number, maxPrecipMm: rain as number, tempMinC: tmin as number, tempMaxC: tmax as number,
    preferredTempC: tpref as number, maxCloudPct: (cloud as number) < 0 ? null : (cloud as number), light: light as Rules['light'],
  };
  if (rules.tempMinC >= rules.tempMaxC) return 'The lowest temperature must be below the highest.';
  if (rules.preferredTempC < rules.tempMinC || rules.preferredTempC > rules.tempMaxC) return 'The preferred temperature must sit between the lowest and highest.';
  if (rules.maxGustKmh < rules.maxWindKmh) return 'Max gusts cannot be lower than max wind.';
  return rules;
}
