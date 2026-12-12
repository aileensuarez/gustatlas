import { query } from '../../../core/backend/db/client.ts';
import { isDemo } from '../../../core/backend/demo.ts';
import type { Rules } from './lib/score.ts';
import type { Light } from './lib/daylight.ts';

export type Profile = { id: number; slug: string; name: string; isPreset: boolean; rules: Rules };

type Row = {
  id: string; slug: string; name: string; is_preset: boolean; max_wind_kmh: number; max_gust_kmh: number; max_precip_mm: number;
  temp_min_c: number; temp_max_c: number; preferred_temp_c: number; max_cloud_pct: number | null; light: Light;
};

const COLUMNS = 'id, slug, name, is_preset, max_wind_kmh, max_gust_kmh, max_precip_mm, temp_min_c, temp_max_c, preferred_temp_c, max_cloud_pct, light';
export const MAX_CUSTOM_PROFILES = 30;

const toProfile = (r: Row): Profile => ({
  id: Number(r.id), slug: r.slug, name: r.name, isPreset: r.is_preset,
  rules: {
    maxWindKmh: r.max_wind_kmh, maxGustKmh: r.max_gust_kmh, maxPrecipMm: r.max_precip_mm, tempMinC: r.temp_min_c, tempMaxC: r.temp_max_c,
    preferredTempC: r.preferred_temp_c, maxCloudPct: r.max_cloud_pct, light: r.light,
  },
});

export async function listProfiles(): Promise<Profile[]> {
  return (await query<Row>(`select ${COLUMNS} from activity_profiles ${isDemo() ? 'where is_preset' : ''} order by is_preset desc, name`)).map(toProfile);
}

export async function getProfile(slug: string): Promise<Profile | null> {
  const rows = await query<Row>(`select ${COLUMNS} from activity_profiles where slug = $1${isDemo() ? ' and is_preset' : ''}`, [slug]);
  return rows[0] ? toProfile(rows[0]) : null;
}

const slugify = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'profile';

export async function addProfile(name: string, rules: Rules): Promise<Profile | 'limit'> {
  const [{ n }] = await query<{ n: string }>('select count(*) as n from activity_profiles where not is_preset');
  if (Number(n) >= MAX_CUSTOM_PROFILES) return 'limit';
  const base = slugify(name);
  const taken = new Set((await query<{ slug: string }>('select slug from activity_profiles where slug = $1 or slug like $2', [base, `${base}-%`])).map(r => r.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  const rows = await query<Row>(
    `insert into activity_profiles (slug, name, max_wind_kmh, max_gust_kmh, max_precip_mm, temp_min_c, temp_max_c, preferred_temp_c, max_cloud_pct, light)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning ${COLUMNS}`,
    [slug, name, rules.maxWindKmh, rules.maxGustKmh, rules.maxPrecipMm, rules.tempMinC, rules.tempMaxC, rules.preferredTempC, rules.maxCloudPct, rules.light]);
  return toProfile(rows[0]!);
}

export async function deleteProfile(id: number): Promise<boolean> {
  return (await query('delete from activity_profiles where id = $1 and not is_preset returning id', [id])).length > 0;
}

export type SavedWindow = { id: number; locationId: number; profileId: number; startsAt: string; endsAt: string; score: number; savedAt: string };

export const MAX_SAVED = 100;

export async function listSaved(): Promise<SavedWindow[]> {
  if (isDemo()) return [];
  const rows = await query<{ id: string; location_id: string; profile_id: string; starts_at: Date; ends_at: Date; score: number; created_at: Date }>(
    'select id, location_id, profile_id, starts_at, ends_at, score, created_at from saved_windows order by starts_at limit $1', [MAX_SAVED]);
  return rows.map(r => ({
    id: Number(r.id), locationId: Number(r.location_id), profileId: Number(r.profile_id), startsAt: r.starts_at.toISOString(),
    endsAt: r.ends_at.toISOString(), score: r.score, savedAt: r.created_at.toISOString(),
  }));
}

export async function saveWindow(w: { locationId: number; profileId: number; startsAt: Date; endsAt: Date; score: number }): Promise<boolean | 'limit'> {
  const [{ n }] = await query<{ n: string }>('select count(*) as n from saved_windows');
  if (Number(n) >= MAX_SAVED) return 'limit';
  const rows = await query(
    'insert into saved_windows (location_id, profile_id, starts_at, ends_at, score) values ($1, $2, $3, $4, $5) on conflict do nothing returning id',
    [w.locationId, w.profileId, w.startsAt, w.endsAt, w.score]);
  return rows.length > 0;
}

export async function deleteSaved(id: number): Promise<boolean> {
  return (await query('delete from saved_windows where id = $1 returning id', [id])).length > 0;
}
