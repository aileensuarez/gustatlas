import type { Request, Response } from 'express';
import { deleteSaved } from '../db.ts';

export async function POST(req: Request, res: Response) {
  const id = Number(req.params.id);
  const removed = Number.isInteger(id) && (await deleteSaved(id));
  if (req.is('application/x-www-form-urlencoded')) return void res.redirect(303, '/profiles');
  res.status(removed ? 200 : 404).json({ removed });
}
