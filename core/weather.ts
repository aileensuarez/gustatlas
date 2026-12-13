// Fixed weather facts shared by the server and the pages (no server code here, so pages may import it).
export const MODELS = [
  { id: 'ecmwf_ifs025', label: 'ECMWF IFS' },
  { id: 'gfs_seamless', label: 'NOAA GFS' },
  { id: 'icon_seamless', label: 'DWD ICON' },
  { id: 'gem_seamless', label: 'Canada GEM' },
] as const;
export type ModelId = (typeof MODELS)[number]['id'];

export const VARIABLES = ['temperature_c', 'precipitation_mm', 'wind_speed_kmh', 'wind_gust_kmh', 'cloud_cover_pct'] as const;
export type Variable = (typeof VARIABLES)[number];

// The poller normally checks hourly. Keep the last response visible if a check fails, but
// do not recommend activity windows from it after three hours without a successful fetch.
export function forecastIsStale(place: { lastSuccessfulAt: string | null }, now = Date.now()): boolean {
  const received = place.lastSuccessfulAt ? Date.parse(place.lastSuccessfulAt) : Number.NaN;
  return !Number.isFinite(received) || now - received > 3 * 3_600_000;
}
