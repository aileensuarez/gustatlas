import type { Request, Response } from 'express';
import { tooMany } from '../../../../core/backend/lib/limit.ts';
import { addProfile, listProfiles } from '../db.ts';
import { BLANK_RULES, readRules } from '../../rules.ts';

export async function GET(_req: Request, res: Response) {
  res.json({ profiles: (await listProfiles()).map(p => ({ slug: p.slug, name: p.name, isPreset: p.isPreset, rules: p.rules })) });
}

// Creates a custom profile. A form post goes back to the profiles page; JSON gets JSON.
export async function POST(req: Request, res: Response) {
  const form = req.is('application/x-www-form-urlencoded');
  const stop = (error: string, status: number) => form ? res.redirect(303, `/profiles?error=${encodeURIComponent(error)}`) : res.status(status).json({ error });
  if (tooMany(`profile:${req.ip}`)) return stop('Too many activities added from this address. Try again later.', 429);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (!name) return stop('Give the activity a name.', 400);
  const rules = readRules(body, BLANK_RULES);
  if (typeof rules === 'string') return stop(rules, 400);
  const saved = await addProfile(name, rules);
  if (saved === 'limit') return stop('The activity list is full. Remove one first.', 409);
  if (form) return void res.redirect(303, `/windows?profile=${saved.slug}`);
  res.status(201).json({ profile: { slug: saved.slug, name: saved.name } });
}
