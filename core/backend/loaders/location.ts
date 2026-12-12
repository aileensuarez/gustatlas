import { isDemo } from '../demo.ts';
import { HttpError, type Context } from '../http.ts';
import { liveHours, tabLocationFromAddress } from '../weather/live.ts';
import { startOfHour } from '../weather/series.ts';
import { byDay, type Day } from '../weather/summary.ts';
import { consensusOf, getLocation, modelHours } from '../weather/store.ts';
import type { ConsensusHour, Location, ModelHour } from '../weather/types.ts';

export type LocationData = {
  location: Location;
  hours: ConsensusHour[]; // the next 72 hours
  now: ModelHour[]; // each model's value for the current hour
  days: Day[];
};

export default async function load({ params, query }: Context): Promise<LocationData> {
  // Demo: a place added in a visitor's tab is fetched live and never stored.
  const tab = isDemo() ? await tabLocationFromAddress(params.slug ?? '', query) : null;
  const location = tab ?? await getLocation(params.slug ?? '');
  if (!location) throw new HttpError(404);
  const from = startOfHour(new Date());
  const until = new Date(from.getTime() + 7 * 24 * 3_600_000);
  const week = tab ? await liveHours(tab, from, until) : await modelHours(location.id, from, until);
  const all = consensusOf(week);
  const first = all[0]?.time;
  return { location, hours: all.slice(0, 72), now: first ? week.filter(h => h.time === first) : [], days: byDay(all, location.timezone) };
}
