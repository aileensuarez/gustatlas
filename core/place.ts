// Place checks and tab-place addresses shared by the server and the pages (no server code here, so pages may import it).
export type PlaceInput = { name: string; country: string | null; latitude: number; longitude: number };

// Checks a place a visitor typed in. Returns the cleaned values, or a short message to show.
export function readPlace(input: Record<string, unknown>): PlaceInput | string {
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
  const name = text(input.name, 80);
  const country = text(input.country, 60) || null;
  const latitude = typeof input.latitude === 'number' ? input.latitude : Number(text(input.latitude, 20).replace(',', '.'));
  const longitude = typeof input.longitude === 'number' ? input.longitude : Number(text(input.longitude, 20).replace(',', '.'));
  if (!name) return 'Give the place a name.';
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) return 'Latitude must be a number from -90 to 90.';
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) return 'Longitude must be a number from -180 to 180.';
  return { name, country, latitude, longitude };
}

// In demo mode a place added by a visitor lives only in that browser tab. Its address is its coordinates,
// such as tab-41p1496-m8p6109 (p is the decimal point, m is minus), so the server needs to remember nothing.
const round = (n: number) => Math.round(n * 1e5) / 1e5;
const encode = (n: number) => String(round(n)).replace('-', 'm').replace('.', 'p');
const decode = (s: string) => Number(s.replace('m', '-').replace('p', '.'));
export const tabSlug = (latitude: number, longitude: number) => `tab-${encode(latitude)}-${encode(longitude)}`;
export const isTabSlug = (slug: string) => slug.startsWith('tab-');

export function readTabSlug(slug: string): { latitude: number; longitude: number } | null {
  const match = /^tab-(m?\d{1,2}(?:p\d{1,5})?)-(m?\d{1,3}(?:p\d{1,5})?)$/.exec(slug);
  if (!match) return null;
  const [latitude, longitude] = [decode(match[1]!), decode(match[2]!)];
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}

// Where a place's page is. A tab place carries its name in the address, because the server does not store it.
export function locationHref(place: { slug: string; name: string; country?: string | null }): string {
  if (!isTabSlug(place.slug)) return `/locations/${place.slug}`;
  const query = new URLSearchParams({ name: place.name, ...(place.country ? { country: place.country } : {}) });
  return `/locations/${place.slug}?${query}`;
}
