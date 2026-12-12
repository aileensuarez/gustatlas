import { readPlace, type PlaceInput } from '../../place.ts';

export type City = PlaceInput & { region: string | null };
export function readCitySearch(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw.trim().replace(/\s+/g, ' ');
  return name.length >= 2 && name.length <= 80 ? name : null;
}
export function parseCities(body: unknown): City[] {
  const results = body && typeof body === 'object' ? (body as { results?: unknown }).results : undefined;
  if (!Array.isArray(results)) return [];
  return results.slice(0, 8).flatMap(item => {
    if (!item || typeof item !== 'object') return [];
    const row = item as Record<string, unknown>;
    if (typeof row.latitude !== 'number' || typeof row.longitude !== 'number') return [];
    const place = readPlace(row);
    if (typeof place === 'string') return [];
    return [{ ...place, region: typeof row.admin1 === 'string' ? row.admin1.slice(0, 80) : null }];
  });
}
const cache = new Map<string, { expires: number; cities: City[] }>();
export function cachedCities(name: string): City[] | undefined {
  const hit = cache.get(name.toLowerCase());
  return hit && hit.expires > Date.now() ? hit.cities : undefined;
}
export async function searchCities(name: string): Promise<City[]> {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name, count: '8', language: 'en', format: 'json' }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error('City search unavailable');
  const cities = parseCities(await response.json());
  const key = name.toLowerCase();
  cache.delete(key);
  cache.set(key, { expires: Date.now() + 15 * 60_000, cities });
  if (cache.size > 200) cache.delete(cache.keys().next().value!);
  return cities;
}
