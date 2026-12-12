import type { Request, Response } from 'express';
import { startOfHour } from '../weather/series.ts';
import { consensusOf, getLocation, modelHours } from '../weather/store.ts';

// Hourly forecast for one place: every model, plus min, max, median and spread per hour.
// ?hours=N (1 to 168, default 72) from the current hour.
export async function GET(req: Request, res: Response) {
  const place = await getLocation(String(req.params.slug));
  if (!place) return void res.status(404).json({ error: 'Not found' });
  const hours = Math.min(168, Math.max(1, Math.floor(Number(req.query.hours)) || 72));
  const from = startOfHour(new Date());
  const models = await modelHours(place.id, from, new Date(from.getTime() + hours * 3_600_000));
  res.json({ location: place, hours: consensusOf(models), models });
}
