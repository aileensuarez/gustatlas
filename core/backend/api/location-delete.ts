import type { Request, Response } from 'express';
import { deleteLocation } from '../weather/store.ts';

// Removes a place a visitor added. The starter places stay.
export async function POST(req: Request, res: Response) {
  const removed = await deleteLocation(String(req.params.slug));
  if (req.is('application/x-www-form-urlencoded')) return void res.redirect(303, '/locations');
  res.status(removed ? 200 : 404).json({ removed });
}
