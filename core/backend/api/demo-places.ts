import type { Request, Response } from 'express';
import { isDemo } from '../demo.ts';
import { tooMany } from '../lib/limit.ts';
import { consensusFor, readTabPlaces, resolveTabPlaces } from '../weather/live.ts';
import { startOfHour } from '../weather/series.ts';
import { outlook } from '../weather/summary.ts';

// Demo only: the next-24-hour outlook for the places in a visitor's tab (?places=[...]). Nothing is stored.
export async function GET(req: Request, res: Response) {
  if (!isDemo()) return void res.status(404).json({ error: 'Not found' });
  if (tooMany(`demo-places:${req.ip}`, 120)) return void res.status(429).json({ error: 'Too many requests. Try again later.' });
  const places = await resolveTabPlaces(readTabPlaces(req.query.places));
  const from = startOfHour(new Date());
  const to = new Date(from.getTime() + 24 * 3_600_000);
  res.json({ places: await Promise.all(places.map(async location => ({ location, outlook: outlook(await consensusFor(location, from, to)) }))) });
}
