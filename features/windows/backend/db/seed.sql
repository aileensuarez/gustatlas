-- Ready-made profiles. Visitors can add their own; these cannot be removed.
insert into activity_profiles (slug, name, max_wind_kmh, max_gust_kmh, max_precip_mm, temp_min_c, temp_max_c, preferred_temp_c, max_cloud_pct, light, is_preset) values
  ('running', 'Running', 25, 40, 0.2, 2, 22, 11, null, 'day', true),
  ('cycling', 'Cycling', 20, 35, 0.1, 6, 28, 17, null, 'day', true),
  ('picnic', 'Picnic', 15, 30, 0, 14, 30, 22, 75, 'day', true),
  ('hiking', 'Hiking', 30, 50, 0.5, 2, 25, 13, null, 'day', true),
  ('stargazing', 'Stargazing', 20, 35, 0, -5, 25, 8, 20, 'night', true)
on conflict do nothing;
