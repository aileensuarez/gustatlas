import type { Request, Response } from 'express';
import { startOfHour } from '../../../../core/backend/weather/series.ts';
import { consensus, getLocation } from '../../../../core/backend/weather/store.ts';
import { mostUncertain, spreadRows } from '../lib/spread.ts';

// ?location=slug (required) &hours=1..168 (default 72) &top=N: only the N most uncertain hours.
export async function GET(req: Request, res: Response) {
  const place = await getLocation(String(req.query.location ?? ''));
  if (!place) return void res.status(404).json({ error: 'Not found' });
  const hours = Math.min(168, Math.max(1, Math.floor(Number(req.query.hours)) || 72));
  const top = Math.min(50, Math.floor(Number(req.query.top)) || 0);
  const from = startOfHour(new Date());
  const rows = spreadRows(await consensus(place.id, from, new Date(from.getTime() + hours * 3_600_000)));
  res.json({
    location: { slug: place.slug, name: place.name, timezone: place.timezone },
    comparableHours: rows.filter(row => row.level !== 'limited').length,
    requestedHours: hours,
    rows: top ? mostUncertain(rows, top) : rows,
  });
}
