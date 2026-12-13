import { createHash } from 'node:crypto';
import { MODELS, VARIABLES, type ModelId, type Values, type Variable } from './types.ts';

// Open-Meteo Forecast API: https://open-meteo.com/en/docs (free for non-commercial use, CC BY 4.0, no key).
const ENDPOINT = process.env.OPEN_METEO_URL ?? 'https://api.open-meteo.com/v1/forecast';
const FIELDS: Record<Variable, string> = {
  temperature_c: 'temperature_2m',
  precipitation_mm: 'precipitation',
  wind_speed_kmh: 'wind_speed_10m',
  wind_gust_kmh: 'wind_gusts_10m',
  cloud_cover_pct: 'cloud_cover',
};

export type FetchedRun = { model: ModelId; hash: string; hours: Array<{ time: Date } & Values> };
export type Fetched = { timezone: string | null; runs: FetchedRun[] };

// Thrown for 429 so the poller can back off. retryAfterSeconds comes from the Retry-After header when present.
export class RateLimited extends Error {
  retryAfterSeconds: number;
  constructor(retryAfterSeconds: number) {
    super('Open-Meteo rate limit reached');
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function buildUrl(latitude: number, longitude: number, days = 7): string {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    hourly: Object.values(FIELDS).join(','),
    models: MODELS.map(m => m.id).join(','),
    forecast_days: String(days),
    timezone: 'auto',
    timeformat: 'unixtime',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    precipitation_unit: 'mm',
  });
  return `${ENDPOINT}?${params}`;
}

const isNumberOrNull = (v: unknown): v is number | null => v === null || (typeof v === 'number' && Number.isFinite(v));

// Turns the API answer into one run per model. Models with no data at this place are left out.
export function parse(body: unknown): Fetched {
  if (!body || typeof body !== 'object') throw new Error('Unexpected Open-Meteo response');
  const { hourly, timezone } = body as { hourly?: Record<string, unknown>; timezone?: unknown };
  const times = hourly?.time;
  if (!hourly || !Array.isArray(times) || !times.length || !times.every((t, i) =>
    Number.isSafeInteger(t) && Math.abs(t) <= 8.64e12 && (i === 0 || t > times[i - 1]))) throw new Error('Unexpected Open-Meteo response');

  const runs: FetchedRun[] = [];
  for (const { id } of MODELS) {
    const columns = {} as Record<Variable, unknown[] | undefined>;
    for (const variable of VARIABLES) {
      const column = hourly[`${FIELDS[variable]}_${id}`];
      columns[variable] = Array.isArray(column) && column.length === times.length && column.every(isNumberOrNull) ? column : undefined;
    }
    const hours = (times as number[]).map((seconds, i) => {
      const values = {} as Values;
      for (const variable of VARIABLES) values[variable] = (columns[variable]?.[i] as number | null | undefined) ?? null;
      return { time: new Date(seconds * 1000), ...values };
    }).filter(hour => VARIABLES.some(v => hour[v] !== null));
    if (!hours.length) continue;
    const hash = createHash('sha256').update(JSON.stringify(hours.map(h => [h.time.getTime(), ...VARIABLES.map(v => h[v])]))).digest('hex');
    runs.push({ model: id, hash, hours });
  }
  if (!runs.length) throw new Error('No usable model data was returned');
  return { timezone: typeof timezone === 'string' ? timezone : null, runs };
}

export async function fetchForecast(latitude: number, longitude: number, signal?: AbortSignal): Promise<Fetched> {
  const timeout = AbortSignal.timeout(20_000);
  const response = await fetch(buildUrl(latitude, longitude), {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    headers: { accept: 'application/json', 'user-agent': 'GustAtlas/1.0 (educational project)' },
  });
  if (response.status === 429) {
    const header = response.headers.get('retry-after');
    const seconds = header === null ? 900 : /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
    throw new RateLimited(Number.isFinite(seconds) ? Math.max(1, Math.ceil(seconds)) : 900);
  }
  if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
  return parse(await response.json());
}
