export type Metric = 'temperature_c' | 'wind_gust_kmh' | 'precipitation_mm';

export const METRICS: Array<{ id: Metric; label: string; unit: string }> = [
  { id: 'temperature_c', label: 'Temperature', unit: '°C' },
  { id: 'wind_gust_kmh', label: 'Wind gusts', unit: 'km/h' },
  { id: 'precipitation_mm', label: 'Rain', unit: 'mm' },
];
