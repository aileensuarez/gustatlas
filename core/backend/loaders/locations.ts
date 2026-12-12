import type { Context } from '../http.ts';
import { MAX_LOCATIONS, listLocations } from '../weather/store.ts';
import type { Location } from '../weather/types.ts';

export type LocationsData = { locations: Location[]; max: number; error: string | null };

export default async function load({ query }: Context): Promise<LocationsData> {
  const error = typeof query.error === 'string' ? query.error.slice(0, 120) : null;
  return { locations: await listLocations(), max: MAX_LOCATIONS, error };
}
