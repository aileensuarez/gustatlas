// Forecasts for places that live only in a visitor's browser tab (demo mode). They are fetched from
// Open-Meteo when asked for and kept in memory for a few minutes, never written to the database.
import { readPlace, readTabSlug, tabSlug, type PlaceInput } from '../../place.ts';
import { tooMany } from '../lib/limit.ts';
import { fetchForecast, type Fetched } from './openmeteo.ts';
import { consensus, consensusOf } from './store.ts';
import { type ConsensusHour, type Location, type ModelHour } from './types.ts';

const KEEP_MS = 15 * 60_000;
const MAX_KEPT = 100;
export const MAX_TAB_PLACES = 8;
type Live = Fetched & { checkedAt: string };
const kept = new Map<string, { at: number; data: Promise<Live> }>();

export function liveForecast(latitude: number, longitude: number): Promise<Live> {
  const key = `${Math.round(latitude * 100)},${Math.round(longitude * 100)}`;
  const hit = kept.get(key);
  if (hit && Date.now() - hit.at < KEEP_MS) return hit.data;
  // Every new fetch counts, so a busy demo cannot use up the weather service's free allowance.
  if (tooMany('live-fetch', 120)) return Promise.reject(new Error('Too many live forecasts were asked for. Try again in a few minutes.'));
  const data = fetchForecast(Math.round(latitude * 100) / 100, Math.round(longitude * 100) / 100).then(fetched => ({ ...fetched, checkedAt: new Date().toISOString() }));
  kept.set(key, { at: Date.now(), data });
  data.catch(() => { if (kept.get(key)?.data === data) kept.delete(key); });
  if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value!);
  return data;
}

// The same shape the database gives: each model's latest values for hours from `from` (inclusive) to `to` (exclusive).
export async function liveHours(place: Pick<Location, 'latitude' | 'longitude'>, from: Date, to: Date): Promise<ModelHour[]> {
  const live = await liveForecast(place.latitude, place.longitude);
  return live.runs.flatMap(run => run.hours.flatMap((h, index) => {
    if (h.time < from || h.time >= to) return [];
    const next = run.hours[index + 1];
    // Match the database's start-of-hour convention for preceding-hour variables.
    const ending = next && next.time.getTime() - h.time.getTime() === 3_600_000 ? next : null;
    return [{
      model: run.model, time: h.time.toISOString(), temperature_c: h.temperature_c,
      precipitation_mm: ending?.precipitation_mm ?? null, wind_speed_kmh: h.wind_speed_kmh,
      wind_gust_kmh: ending?.wind_gust_kmh ?? null, cloud_cover_pct: h.cloud_cover_pct,
    }];
  })).sort((a, b) => a.time.localeCompare(b.time) || a.model.localeCompare(b.model));
}

// A place from the database (any id above 0) or from a browser tab (id 0).
export async function consensusFor(place: Location, from: Date, to: Date): Promise<ConsensusHour[]> {
  return place.id === 0 ? consensusOf(await liveHours(place, from, to)) : consensus(place.id, from, to);
}

// ?places=[{"name":"Porto","country":"Portugal","latitude":41.15,"longitude":-8.61}, ...] from a visitor's tab.
export function readTabPlaces(raw: unknown): PlaceInput[] {
  let list: unknown;
  try { list = JSON.parse(typeof raw === 'string' ? raw.slice(0, 6000) : 'null'); } catch { return []; }
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const places: PlaceInput[] = [];
  for (const item of list.slice(0, MAX_TAB_PLACES)) {
    const place = item && typeof item === 'object' ? readPlace(item as Record<string, unknown>) : 'invalid';
    if (typeof place === 'string') continue;
    const slug = tabSlug(place.latitude, place.longitude);
    if (!seen.has(slug)) { seen.add(slug); places.push(place); }
  }
  return places;
}

export async function tabLocation(place: PlaceInput): Promise<Location | null> {
  try {
    const live = await liveForecast(place.latitude, place.longitude);
    return {
      id: 0, slug: tabSlug(place.latitude, place.longitude), name: place.name, country: place.country, latitude: place.latitude, longitude: place.longitude,
      timezone: live.timezone, isSeed: false, lastSuccessfulAt: live.checkedAt, lastCheckedAt: live.checkedAt, lastError: null, latestRunAt: live.checkedAt,
    };
  } catch {
    return null; // the weather service is busy: this place is left out for now
  }
}

export async function resolveTabPlaces(places: PlaceInput[]): Promise<Location[]> {
  return (await Promise.all(places.map(tabLocation))).filter((p): p is Location => p !== null);
}

// The page of one tab place: its coordinates are in the address, its name and country in the query.
export async function tabLocationFromAddress(slug: string, query: Record<string, unknown>): Promise<Location | null> {
  const at = readTabSlug(slug);
  if (!at) return null;
  const place = readPlace({ name: query.name, country: query.country, ...at });
  return typeof place === 'string' ? null : tabLocation(place);
}
