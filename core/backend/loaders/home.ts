import type { Context } from '../http.ts';
import { outlook, type Outlook } from '../weather/summary.ts';
import { startOfHour } from '../weather/series.ts';
import { consensus, listLocations } from '../weather/store.ts';
import type { Location } from '../weather/types.ts';

export type HomeData = { places: Array<{ location: Location; outlook: Outlook | null }> };

export default async function load(_context: Context): Promise<HomeData> {
  const from = startOfHour(new Date());
  const to = new Date(from.getTime() + 24 * 3_600_000);
  const locations = await listLocations();
  const places = await Promise.all(locations.map(async location => ({ location, outlook: outlook(await consensus(location.id, from, to)) })));
  return { places };
}
