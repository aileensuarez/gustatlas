import { appPath } from '../paths';
import { tabSlug, type PlaceInput } from '../place';
import { useDemo } from './demo';
import { useTabPlaces } from './tabPlaces';

type Known = PlaceInput & { slug: string };
export function useAddLocation(known: Known[]) {
  const demo = useDemo();
  const tab = useTabPlaces();
  return async (place: PlaceInput, signal?: AbortSignal): Promise<Known> => {
    // Reuse an exact stored location, never substitute a nearby city for device coordinates.
    const slug = tabSlug(place.latitude, place.longitude);
    const existing = known.find(p => tabSlug(p.latitude, p.longitude) === slug) ?? tab.places.find(p => p.slug === slug);
    if (existing) return existing;
    if (demo) {
      const added = tab.add(place);
      if (added === 'limit') throw new Error('This tab is full. Remove an added location first.');
      if (added === 'storage') throw new Error('Your browser could not save this location in the tab. Allow session storage and try again.');
      if (added === 'duplicate') throw new Error('This location is already added.');
      return added;
    }
    const response = await fetch(appPath('/api/locations'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(place), signal });
    const result = await response.json() as { location?: Known; error?: string };
    if (!response.ok || !result.location) throw new Error(result.error ?? 'Could not add this location. Try again.');
    return result.location;
  };
}
