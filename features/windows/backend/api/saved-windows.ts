import type { Request, Response } from 'express';
import { tooMany } from '../../../../core/backend/lib/limit.ts';
import { getLocation } from '../../../../core/backend/weather/store.ts';
import { getProfile, listSaved, saveWindow } from '../db.ts';

// Saves a window the ranker found. Fields: location (slug), profile (slug), start, end (ISO times), score.
export async function POST(req: Request, res: Response) {
  const form = req.is('application/x-www-form-urlencoded');
  const stop = (error: string, status: number) => form ? res.redirect(303, `/profiles?error=${encodeURIComponent(error)}`) : res.status(status).json({ error });
  if (tooMany(`save:${req.ip}`, 20)) return stop('Too many saves from this address. Try again later.', 429);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const [place, profile] = await Promise.all([getLocation(String(body.location ?? '')), getProfile(String(body.profile ?? ''))]);
  const startsAt = new Date(String(body.start ?? ''));
  const endsAt = new Date(String(body.end ?? ''));
  const score = Number(body.score);
  const soon = Date.now() + 9 * 24 * 3_600_000;
  if (!place || !profile) return stop('That location or activity no longer exists.', 404);
  if (!(startsAt.getTime() > Date.now() - 3_600_000 && startsAt.getTime() < soon) || !(endsAt > startsAt) || endsAt.getTime() - startsAt.getTime() > 24 * 3_600_000) {
    return stop('That time window is not valid.', 400);
  }
  if (!Number.isFinite(score) || score < 0 || score > 100) return stop('That score is not valid.', 400);
  const saved = await saveWindow({ locationId: place.id, profileId: profile.id, startsAt, endsAt, score });
  if (saved === 'limit') return stop('The saved list is full. Delete some first.', 409);
  if (form) return void res.redirect(303, '/profiles?done=saved');
  const record = (await listSaved()).find(item => item.locationId === place.id && item.profileId === profile.id && item.startsAt === startsAt.toISOString());
  if (!record) return stop('The saved window changed. Refresh and try again.', 409);
  res.status(saved ? 201 : 200).json({ saved, id: record.id });
}
