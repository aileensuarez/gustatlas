import { forecastIsStale } from '../../../../core/weather.ts';
import { startOfHour } from '../../../../core/backend/weather/series.ts';
import { consensusFor } from '../../../../core/backend/weather/live.ts';
import type { Location } from '../../../../core/backend/weather/types.ts';
import { findWindows, scoreHour, type Rules, type Search, type Window } from './score.ts';

export type PlaceWindow = Window & { location: { id: number; slug: string; name: string; timezone: string | null } };

// The best windows for one place over the next `days` days.
export async function windowsFor(place: Location, rules: Rules, days: number, search: Search): Promise<PlaceWindow[]> {
  if (forecastIsStale(place)) return [];
  const now = new Date();
  const from = startOfHour(now);
  if (from < now) from.setUTCHours(from.getUTCHours() + 1);
  const hours = await consensusFor(place, from, new Date(from.getTime() + days * 24 * 3_600_000));
  const scores = hours.map(h => scoreHour(h, rules, place));
  const location = { id: place.id, slug: place.slug, name: place.name, timezone: place.timezone };
  return findWindows(scores, search).map(w => ({ ...w, location }));
}

// The best windows across several places, best first.
export async function windowsAcross(places: Location[], rules: Rules, days: number, search: Search): Promise<PlaceWindow[]> {
  const all = (await Promise.all(places.map(p => windowsFor(p, rules, days, { ...search, top: search.top })))).flat();
  return all.sort((a, b) => b.score - a.score || a.start.localeCompare(b.start)).slice(0, search.top);
}
