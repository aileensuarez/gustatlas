import { HttpError, type Context } from '../../../../core/backend/http.ts';
import { startOfHour } from '../../../../core/backend/weather/series.ts';
import { consensusOf, listLocations, modelHours } from '../../../../core/backend/weather/store.ts';
import type { Location, ModelHour } from '../../../../core/backend/weather/types.ts';
import { spreadRows, type SpreadRow } from '../lib/spread.ts';

export type ModelsData = { locations: Location[]; location: Location; rows: SpreadRow[]; models: ModelHour[]; only: boolean };

const HOURS = 72;

export default async function load({ query }: Context): Promise<ModelsData> {
  const locations = await listLocations();
  const wanted = typeof query.location === 'string' ? query.location : locations[0]?.slug;
  const location = locations.find(l => l.slug === wanted);
  if (!location) throw new HttpError(404);
  const from = startOfHour(new Date());
  const models = await modelHours(location.id, from, new Date(from.getTime() + HOURS * 3_600_000));
  return { locations, location, rows: spreadRows(consensusOf(models)), models, only: query.only === 'uncertain' };
}
