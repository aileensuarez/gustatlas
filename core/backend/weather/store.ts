import { query, transaction } from '../db/client.ts';
import { isDemo } from '../demo.ts';
import type { Fetched } from './openmeteo.ts';
import { summarize } from './series.ts';
import { VARIABLES, type ConsensusHour, type Location, type ModelHour, type ModelId, type RunHour, type Variable } from './types.ts';

export const MAX_LOCATIONS = 24;

type LocationRow = {
  id: string; slug: string; name: string; country: string | null; latitude: number; longitude: number; timezone: string | null;
  is_seed: boolean; last_checked_at: Date | null; last_error: string | null; latest_run_at: Date | null; last_successful_at: Date | null;
};

const LOCATION_COLUMNS = `l.id, l.slug, l.name, l.country, l.latitude::float8 as latitude, l.longitude::float8 as longitude,
  l.timezone, l.is_seed, l.last_checked_at, l.last_error,
  (select max(issued_at) from forecast_runs r where r.location_id = l.id) as latest_run_at,
  (select max(observed_at) from forecast_runs r where r.location_id = l.id) as last_successful_at`;

const toLocation = (row: LocationRow): Location => ({
  id: Number(row.id), slug: row.slug, name: row.name, country: row.country, latitude: row.latitude, longitude: row.longitude,
  timezone: row.timezone, isSeed: row.is_seed, lastCheckedAt: row.last_checked_at?.toISOString() ?? null,
  lastError: row.last_error, lastSuccessfulAt: row.last_successful_at?.toISOString() ?? null, latestRunAt: row.latest_run_at?.toISOString() ?? null,
});

export async function listLocations(): Promise<Location[]> {
  const rows = await query<LocationRow>(`select ${LOCATION_COLUMNS} from locations l ${isDemo() ? 'where l.is_seed' : ''} order by l.is_seed desc, l.name`);
  return rows.map(toLocation);
}

export async function getLocation(slug: string): Promise<Location | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return null;
  const rows = await query<LocationRow>(`select ${LOCATION_COLUMNS} from locations l where l.slug = $1${isDemo() ? ' and l.is_seed' : ''}`, [slug]);
  return rows[0] ? toLocation(rows[0]) : null;
}

const slugify = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'place';

export type NewLocation = { name: string; country?: string | null; latitude: number; longitude: number };

// Returns the saved location, or a reason it was refused.
export async function addLocation(input: NewLocation): Promise<{ location: Location } | { error: 'limit' | 'duplicate' }> {
  return transaction(async db => {
    await db.query("select pg_advisory_xact_lock(hashtext('locations'))");
    const { rows: [count] } = await db.query<{ n: string }>('select count(*) as n from locations');
    if (Number(count!.n) >= MAX_LOCATIONS) return { error: 'limit' as const };
    const latitude = Math.round(input.latitude * 1e5) / 1e5;
    const longitude = Math.round(input.longitude * 1e5) / 1e5;
    const same = await db.query('select 1 from locations where latitude = $1 and longitude = $2', [latitude, longitude]);
    if (same.rowCount) return { error: 'duplicate' as const };
    const base = slugify(input.name);
    const taken = new Set((await db.query<{ slug: string }>('select slug from locations where slug = $1 or slug like $2', [base, `${base}-%`])).rows.map(r => r.slug));
    let slug = base;
    for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
    const { rows } = await db.query<LocationRow>(
      `insert into locations (slug, name, country, latitude, longitude) values ($1, $2, $3, $4, $5)
       returning id, slug, name, country, latitude::float8 as latitude, longitude::float8 as longitude, timezone, is_seed,
         last_checked_at, last_error, null::timestamptz as latest_run_at, null::timestamptz as last_successful_at`,
      [slug, input.name, input.country ?? null, latitude, longitude]);
    return { location: toLocation(rows[0]!) };
  });
}

// Only places added by visitors can be removed; the starter locations stay.
export async function deleteLocation(slug: string): Promise<boolean> {
  const rows = await query('delete from locations where slug = $1 and not is_seed returning id', [slug]);
  return rows.length > 0;
}

// Stores one fetch. A model whose forecast is identical to its latest stored run adds nothing.
export async function saveFetch(locationId: number, fetched: Fetched, issuedAt: Date): Promise<number> {
  if (!fetched.runs.length) throw new Error('No usable model data was returned');
  return transaction(async db => {
    await db.query('select pg_advisory_xact_lock($1::bigint)', [locationId]);
    const { rows: [newest] } = await db.query<{ observed: Date | null }>(
      'select max(observed_at) as observed from forecast_runs where location_id = $1', [locationId]);
    if (newest?.observed && newest.observed >= issuedAt) return 0;
    let added = 0;
    for (const run of fetched.runs) {
      const { rows: [latest] } = await db.query<{ id: string; payload_hash: string }>(
        'select id, payload_hash from forecast_runs where location_id = $1 and model = $2 order by issued_at desc limit 1', [locationId, run.model]);
      if (latest?.payload_hash === run.hash) {
        await db.query('update forecast_runs set observed_at = $2 where id = $1', [latest.id, issuedAt]);
        continue;
      }
      const { rows: [saved] } = await db.query<{ id: string }>(
        'insert into forecast_runs (location_id, model, issued_at, payload_hash, observed_at) values ($1, $2, $3, $4, $3) on conflict do nothing returning id',
        [locationId, run.model, issuedAt, run.hash]);
      if (!saved) continue;
      await db.query(
        `insert into hourly_forecasts (run_id, target_time, temperature_c, precipitation_mm, wind_speed_kmh, wind_gust_kmh, cloud_cover_pct)
         select $1, * from unnest($2::timestamptz[], $3::real[], $4::real[], $5::real[], $6::real[], $7::real[])`,
        [saved.id, run.hours.map(h => h.time), ...VARIABLES.map(v => run.hours.map(h => h[v]))]);
      added++;
    }
    await db.query('update locations set last_checked_at = $2, last_error = null, timezone = coalesce($3, timezone) where id = $1',
      [locationId, issuedAt, fetched.timezone]);
    return added;
  });
}

export async function markError(locationId: number, message: string) {
  await query('update locations set last_checked_at = now(), last_error = $2 where id = $1', [locationId, message.slice(0, 200)]);
}

type HourRow = Record<Variable, number | null> & { model: ModelId; target_time: Date };

// The latest successful fetch, from `from` (inclusive) to `to` (exclusive).
// Open-Meteo's precipitation and gust timestamps mark the end of the hour; the UI
// and window rules use its start. Read those fields from the following timestamp.
export async function modelHours(locationId: number, from: Date, to: Date): Promise<ModelHour[]> {
  const rows = await query<HourRow>(
    `with latest as (
       select id, model from forecast_runs
       where location_id = $1 and observed_at = (select max(observed_at) from forecast_runs where location_id = $1)
     )
     select l.model, h.target_time, h.temperature_c, ending.precipitation_mm, h.wind_speed_kmh, ending.wind_gust_kmh, h.cloud_cover_pct
     from latest l join hourly_forecasts h on h.run_id = l.id
     left join hourly_forecasts ending on ending.run_id = h.run_id and ending.target_time = h.target_time + interval '1 hour'
     where h.target_time >= $2 and h.target_time < $3 order by h.target_time, l.model`, [locationId, from, to]);
  return rows.map(r => ({
    model: r.model, time: r.target_time.toISOString(), temperature_c: r.temperature_c, precipitation_mm: r.precipitation_mm,
    wind_speed_kmh: r.wind_speed_kmh, wind_gust_kmh: r.wind_gust_kmh, cloud_cover_pct: r.cloud_cover_pct,
  }));
}

// Groups model hours into one entry per hour with min, max, median and spread for every variable.
export function consensusOf(hours: ModelHour[]): ConsensusHour[] {
  const byTime = new Map<string, ModelHour[]>();
  for (const hour of hours) byTime.set(hour.time, [...(byTime.get(hour.time) ?? []), hour]);
  return [...byTime].sort(([a], [b]) => a.localeCompare(b)).map(([time, group]) => {
    const entry = { time, models: group.length } as ConsensusHour;
    for (const variable of VARIABLES) entry[variable] = summarize(group.map(h => h[variable]));
    return entry;
  });
}

export async function consensus(locationId: number, from: Date, to: Date): Promise<ConsensusHour[]> {
  return consensusOf(await modelHours(locationId, from, to));
}

// Up to `runs` most recent runs of every model, for the hours from `from` on. Used to see how a forecast changed.
export async function runHours(locationId: number, from: Date, runs = 12): Promise<RunHour[]> {
  const rows = await query<HourRow & { issued_at: Date }>(
    `with recent as (
       select id, model, issued_at, row_number() over (partition by model order by issued_at desc) as n
       from forecast_runs where location_id = $1)
     select r.model, r.issued_at, h.target_time, h.temperature_c, ending.precipitation_mm, h.wind_speed_kmh, ending.wind_gust_kmh, h.cloud_cover_pct
     from recent r join hourly_forecasts h on h.run_id = r.id
     left join hourly_forecasts ending on ending.run_id = h.run_id and ending.target_time = h.target_time + interval '1 hour'
     where r.n <= $3 and h.target_time >= $2 order by r.issued_at, h.target_time`, [locationId, from, runs]);
  return rows.map(r => ({
    model: r.model, issuedAt: r.issued_at.toISOString(), time: r.target_time.toISOString(), temperature_c: r.temperature_c,
    precipitation_mm: r.precipitation_mm, wind_speed_kmh: r.wind_speed_kmh, wind_gust_kmh: r.wind_gust_kmh, cloud_cover_pct: r.cloud_cover_pct,
  }));
}
