import type { Request, Response } from 'express';
import { tooMany } from '../lib/limit.ts';
import { readPlace } from '../weather/place.ts';
import { refreshPlace } from '../weather/refresh.ts';
import { addLocation, listLocations } from '../weather/store.ts';

export async function GET(_req: Request, res: Response) {
  res.json({ locations: await listLocations() });
}

// Saves a place and starts its first live fetch. A form post goes back to the page; JSON gets JSON.
export async function POST(req: Request, res: Response) {
  const form = req.is('application/x-www-form-urlencoded');
  const stop = (error: string, status: number) => form ? res.redirect(303, `/locations?error=${encodeURIComponent(error)}`) : res.status(status).json({ error });
  if (tooMany(`add:${req.ip}`)) return stop('Too many places added from this address. Try again later.', 429);
  const place = readPlace(req.body ?? {});
  if (typeof place === 'string') return stop(place, 400);
  const saved = await addLocation(place);
  if ('error' in saved) {
    return stop(saved.error === 'limit' ? 'The place list is full. Remove one first.' : 'A place at those coordinates already exists.', 409);
  }
  // Don't make the visitor wait for the weather service; the page shows "fetching" until it arrives.
  refreshPlace(saved.location).catch(error => console.error('refresh failed:', (error as Error).message));
  if (form) return res.redirect(303, `/locations/${saved.location.slug}`);
  res.status(201).json({ location: saved.location });
}
