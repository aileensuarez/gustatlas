import type { Request, Response } from 'express';
import { deleteProfile } from '../db.ts';

// Deletes a custom profile (and the windows saved with it). Ready-made profiles stay.
export async function POST(req: Request, res: Response) {
  const id = Number(req.params.id);
  const removed = Number.isInteger(id) && (await deleteProfile(id));
  if (req.is('application/x-www-form-urlencoded')) return void res.redirect(303, '/profiles');
  res.status(removed ? 200 : 404).json({ removed });
}
