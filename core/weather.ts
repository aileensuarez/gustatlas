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
