// Sun height above the horizon in degrees (NOAA-style approximation, good to about half a degree).
export function sunElevation(date: Date, latitude: number, longitude: number): number {
  const rad = Math.PI / 180;
  const d = date.getTime() / 86_400_000 + 2440587.5 - 2451545.0; // days since J2000
  const mean = (280.46 + 0.9856474 * d) % 360;
  const anomaly = ((357.528 + 0.9856003 * d) % 360) * rad;
  const lambda = (mean + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) * rad;
  const tilt = (23.439 - 0.0000004 * d) * rad;
  const ascension = Math.atan2(Math.cos(tilt) * Math.sin(lambda), Math.cos(lambda));
  const declination = Math.asin(Math.sin(tilt) * Math.sin(lambda));
  const sidereal = ((18.697374558 + 24.06570982441908 * d) % 24) * 15; // degrees
  const hour = (sidereal + longitude) * rad - ascension;
  const lat = latitude * rad;
  return Math.asin(Math.sin(lat) * Math.sin(declination) + Math.cos(lat) * Math.cos(declination) * Math.cos(hour)) / rad;
}

export type Light = 'day' | 'night' | 'any';

// day: sun above the horizon. night: properly dark (sun more than 12 degrees down, so stars show).
export function lightOk(light: Light, date: Date, latitude: number, longitude: number): boolean {
  if (light === 'any') return true;
  const elevation = sunElevation(date, latitude, longitude);
  return light === 'day' ? elevation > -0.833 : elevation < -12;
}
