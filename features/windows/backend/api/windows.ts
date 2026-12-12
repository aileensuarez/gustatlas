import type { Request, Response } from 'express';
import { isDemo } from '../../../../core/backend/demo.ts';
import { readTabPlaces, resolveTabPlaces } from '../../../../core/backend/weather/live.ts';
import { listLocations } from '../../../../core/backend/weather/store.ts';
import { readWindowQuery } from '../lib/query.ts';
import { windowsAcross } from '../lib/rank.ts';

// ?location=slug|all &profile=slug, plus optional rule overrides, days, min, hours, top (1 to 20).
export async function GET(req: Request, res: Response) {
  const top = Math.min(20, Math.max(1, Math.floor(Number(req.query.top)) || 5));
  const read = await readWindowQuery(req.query, top);
  if (typeof read === 'string') return void res.status(400).json({ error: read });
  const locations = [...await listLocations(), ...(isDemo() ? await resolveTabPlaces(readTabPlaces(req.query.places)) : [])];
  const wanted = typeof req.query.location === 'string' ? req.query.location : 'all';
  const places = wanted === 'all' ? locations : locations.filter(l => l.slug === wanted);
  if (!places.length) return void res.status(404).json({ error: 'Not found' });
  res.json({ profile: { slug: read.profile.slug, name: read.profile.name }, rules: read.rules, windows: await windowsAcross(places, read.rules, read.days, read.search) });
}
