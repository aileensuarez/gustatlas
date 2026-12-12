import { query } from '../db/client.ts';

export function retentionDays(value: string | undefined): number {
  const days = Number(value);
  return Number.isInteger(days) && days >= 2 && days <= 30 ? days : 7;
}

// Keep the newest snapshot for every location/model during provider outages.
// Deleting a run also removes its hourly values through the foreign key.
export async function pruneForecastHistory(): Promise<number> {
  const rows = await query<{ id: string }>(`
    delete from forecast_runs r
    where issued_at < now() - ($1 * interval '1 day')
      and id not in (select distinct on (location_id, model) id from forecast_runs order by location_id, model, issued_at desc, id desc)
    returning id`, [retentionDays(process.env.FORECAST_RETENTION_DAYS)]);
  return rows.length;
}
