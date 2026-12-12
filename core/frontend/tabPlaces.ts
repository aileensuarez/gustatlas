import { tabSlug, type PlaceInput } from '../place';
import { useTabList } from './tab';

export type TabPlace = PlaceInput & { slug: string };
export const MAX_TAB_PLACES = 8;
const EMPTY: TabPlace[] = [];

// Places a visitor added in this browser tab (demo mode).
export function useTabPlaces() {
  const [places, set] = useTabList<TabPlace>('gustatlas:tab:places', EMPTY);
  return {
    places,
    add(input: PlaceInput): TabPlace | 'duplicate' | 'limit' | 'storage' {
      const place = { ...input, latitude: Math.round(input.latitude * 1e5) / 1e5, longitude: Math.round(input.longitude * 1e5) / 1e5 };
      const slug = tabSlug(place.latitude, place.longitude);
      if (places.some(p => p.slug === slug)) return 'duplicate';
      if (places.length >= MAX_TAB_PLACES) return 'limit';
      const added = { ...place, slug };
      if (!set([...places, added])) return 'storage';
      return added;
    },
    remove(slug: string) { set(places.filter(p => p.slug !== slug)); },
  };
}

// What the server needs to know about these places for one request.
export const placesParam = (places: TabPlace[]) =>
  JSON.stringify(places.map(({ name, country, latitude, longitude }) => ({ name, country, latitude, longitude })));
