import type { Location } from './types.ts';
import { fetchForecast } from './openmeteo.ts';
import { saveFetch } from './store.ts';

// Fetches one place from Open-Meteo and stores what changed. Returns how many new runs were saved.
export async function refreshPlace(place: Pick<Location, 'id' | 'latitude' | 'longitude'>, signal?: AbortSignal): Promise<number> {
  const fetched = await fetchForecast(place.latitude, place.longitude, signal);
  return saveFetch(place.id, fetched, new Date());
}
