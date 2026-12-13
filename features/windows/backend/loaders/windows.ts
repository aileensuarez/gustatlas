import { forecastIsStale } from '../../../../core/weather.ts';
import type { Context } from '../../../../core/backend/http.ts';
import { isDemo } from '../../../../core/backend/demo.ts';
import { readTabPlaces, resolveTabPlaces } from '../../../../core/backend/weather/live.ts';
import { listLocations } from '../../../../core/backend/weather/store.ts';
import type { Location } from '../../../../core/backend/weather/types.ts';
import { listSaved, listProfiles, type Profile } from '../db.ts';
import { windowsAcross, type PlaceWindow } from '../lib/rank.ts';
import { readWindowQuery } from '../lib/query.ts';
import type { Rules, Search } from '../lib/score.ts';

export type WindowsData = {
  profiles: Profile[];
  indexable: boolean;
  stalePlaces: number;
  saved: Awaited<ReturnType<typeof listSaved>>;
  locations: Location[];
  place: string; // a location slug, or "all"
  profile: Profile | null;
  rules: Rules | null;
  custom: boolean;
  days: number;
  search: Search | null;
  windows: PlaceWindow[];
  error: string | null;
};

export default async function load({ query }: Context): Promise<WindowsData> {
  const [profiles, starters, mine, saved] = await Promise.all([listProfiles(), listLocations(), isDemo() ? resolveTabPlaces(readTabPlaces(query.places)) : [], listSaved()]);
  const locations = [...starters, ...mine];
  const place = typeof query.location === 'string' && locations.some(l => l.slug === query.location) ? query.location : 'all';
  const read = await readWindowQuery(query, 12);
  const base = { profiles, locations, place, saved, indexable: Object.keys(query).length === 0 };
  if (typeof read === 'string') return { ...base, stalePlaces: 0, profile: null, rules: null, custom: false, days: 7, search: null, windows: [], error: read };
  const places = place === 'all' ? locations : locations.filter(l => l.slug === place);
  const windows = await windowsAcross(places, read.rules, read.days, read.search);
  return { ...base, stalePlaces: places.filter(p => forecastIsStale(p)).length, profile: read.profile, rules: read.rules, custom: read.custom, days: read.days, search: read.search, windows, error: null };
}
