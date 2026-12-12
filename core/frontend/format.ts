// Formatting that gives the same text on the server and in the browser (no locale surprises).
const parts = (iso: string | number, timeZone: string | null, options: Intl.DateTimeFormatOptions) => {
  const out: Record<string, string> = {};
  let formatter: Intl.DateTimeFormat;
  try { formatter = new Intl.DateTimeFormat('en-GB', { timeZone: timeZone ?? 'UTC', hourCycle: 'h23', ...options }); }
  catch { formatter = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hourCycle: 'h23', ...options }); }
  for (const p of formatter.formatToParts(new Date(iso))) out[p.type] = p.value;
  return out;
};

// "Thu 14:00"
export function dayHour(iso: string | number, timeZone: string | null): string {
  const p = parts(iso, timeZone, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  return `${p.weekday} ${p.hour}:${p.minute}`;
}

// "14:00"
export function hourOnly(iso: string | number, timeZone: string | null): string {
  const p = parts(iso, timeZone, { hour: '2-digit', minute: '2-digit' });
  return `${p.hour}:${p.minute}`;
}

// "Thu 10 Dec" for a local calendar date like 2026-12-10
export function dateLabel(date: string): string {
  const p = parts(`${date}T12:00:00Z`, 'UTC', { weekday: 'short', day: 'numeric', month: 'short' });
  return `${p.weekday} ${p.day} ${p.month}`;
}

// "10 Dec, 14:05 UTC"
export function stamp(iso: string | null): string {
  if (!iso) return 'not yet';
  const p = parts(iso, 'UTC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return `${p.day} ${p.month}, ${p.hour}:${p.minute} UTC`;
}

export const num = (value: number | null | undefined, digits = 0, unit = '') =>
  value === null || value === undefined ? '–' : `${value.toFixed(digits).replace(/^-0$/, '0')}${unit}`;

export const temp = (v: number | null | undefined) => num(v, 0, '°');
export const wind = (v: number | null | undefined) => num(v, 0, ' km/h');
export const rain = (v: number | null | undefined) => num(v, 1, ' mm');

export const coords = (latitude: number, longitude: number) =>
  `${Math.abs(latitude).toFixed(2)}°${latitude >= 0 ? 'N' : 'S'} ${Math.abs(longitude).toFixed(2)}°${longitude >= 0 ? 'E' : 'W'}`;

// Straight-line distance in km between two points.
export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLon - aLon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
