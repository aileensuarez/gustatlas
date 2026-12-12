import { HttpError, type Context } from '../../../../core/backend/http.ts';
import { startOfHour } from '../../../../core/backend/weather/series.ts';
import { getLocation, listLocations, runHours } from '../../../../core/backend/weather/store.ts';
import type { Location } from '../../../../core/backend/weather/types.ts';
import { METRICS, biggest, changes, runSummaries, trace, type Change, type Metric, type RunSummary, type Trace } from '../lib/drift.ts';

export type DriftData = {
  locations: Location[];
  location: Location;
  metric: Metric;
  summaries: RunSummary[];
  changes: Change[];
  target: string | null;
  traces: Trace[];
};

export default async function load({ query }: Context): Promise<DriftData> {
  const locations = await listLocations();
  const slug = typeof query.location === 'string' ? query.location : locations[0]?.slug;
  const location = slug ? await getLocation(slug) : null;
  if (!location) throw new HttpError(404);
  const metric = METRICS.find(m => m.id === query.metric)?.id ?? 'temperature_c';
  const rows = await runHours(location.id, startOfHour(new Date()), 24);
  const list = biggest(changes(rows, metric), 15);
  const asked = typeof query.target === 'string' && list.some(c => c.time === query.target) ? query.target : null;
  const target = asked ?? list[0]?.time ?? null;
  return { locations, location, metric, summaries: runSummaries(rows), changes: list, target, traces: target ? trace(rows, metric, target) : [] };
}
