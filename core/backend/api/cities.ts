import type { Request, Response } from 'express';
import { tooMany } from '../lib/limit.ts';
import { cachedCities, readCitySearch, searchCities } from '../weather/geocoding.ts';

// Fixed upstream endpoint, bounded input/results/cache, no database writes.
export async function GET(req: Request, res: Response) {
  res.set('Cache-Control', 'no-store').set('X-Robots-Tag', 'noindex');
  const name = readCitySearch(req.query.q);
  if (!name) return void res.status(400).json({ error: 'Enter a city name between 2 and 80 characters.' });
  if (tooMany(`city-search:${req.ip}`, 40)) return void res.status(429).json({ error: 'Too many searches. Please try again later.' });
  const cached = cachedCities(name);
  if (cached) return void res.json({ cities: cached });
  if (tooMany('city-search:all', 120) || tooMany('city-search:daily', 6000, 24 * 60 * 60_000)) {
    return void res.status(429).json({ error: 'City search is busy. Please try again later.' });
  }
  try { res.json({ cities: await searchCities(name) }); }
  catch { res.status(503).json({ error: 'City search is unavailable right now. Please try again.' }); }
}
