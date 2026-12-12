import type { Request, Response } from 'express';
import { startOfHour } from '../../../../core/backend/weather/series.ts';
import { getLocation, runHours } from '../../../../core/backend/weather/store.ts';
import { METRICS, biggest, changes, runSummaries } from '../lib/drift.ts';

// ?location=slug (required) &metric=temperature_c|wind_gust_kmh|precipitation_mm &top=N (1 to 30, default 5).
export async function GET(req: Request, res: Response) {
  const place = await getLocation(String(req.query.location ?? ''));
  if (!place) return void res.status(404).json({ error: 'Not found' });
  const metric = METRICS.find(m => m.id === req.query.metric)?.id ?? 'temperature_c';
  const top = Math.min(30, Math.max(1, Math.floor(Number(req.query.top)) || 5));
  const rows = await runHours(place.id, startOfHour(new Date()), 24);
  res.json({ location: { slug: place.slug, name: place.name, timezone: place.timezone }, metric, summaries: runSummaries(rows), changes: biggest(changes(rows, metric), top) });
}
