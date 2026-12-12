-- Starter locations with real coordinates. Forecasts are fetched live from Open-Meteo on startup.
insert into locations (slug, name, country, latitude, longitude, is_seed) values
  ('malaga', 'Málaga', 'Spain', 36.7213, -4.4214, true),
  ('lisbon', 'Lisbon', 'Portugal', 38.7223, -9.1393, true),
  ('edinburgh', 'Edinburgh', 'United Kingdom', 55.9533, -3.1883, true),
  ('reykjavik', 'Reykjavik', 'Iceland', 64.1466, -21.9426, true),
  ('seattle', 'Seattle', 'United States', 47.6062, -122.3321, true),
  ('denver', 'Denver', 'United States', 39.7392, -104.9903, true),
  ('cape-town', 'Cape Town', 'South Africa', -33.9249, 18.4241, true),
  ('tokyo', 'Tokyo', 'Japan', 35.6762, 139.6503, true),
  ('sydney', 'Sydney', 'Australia', -33.8688, 151.2093, true)
on conflict do nothing;
