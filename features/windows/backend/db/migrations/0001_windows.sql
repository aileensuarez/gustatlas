-- Scoring rules ("activity profiles") and windows a visitor saved.
create table activity_profiles (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 60),
  max_wind_kmh real not null check (max_wind_kmh between 1 and 150),
  max_gust_kmh real not null check (max_gust_kmh between 1 and 250),
  max_precip_mm real not null check (max_precip_mm between 0 and 20),
  temp_min_c real not null check (temp_min_c between -50 and 50),
  temp_max_c real not null check (temp_max_c between -50 and 60),
  preferred_temp_c real not null,
  max_cloud_pct real check (max_cloud_pct between 0 and 100),
  light text not null default 'day' check (light in ('day', 'night', 'any')),
  is_preset boolean not null default false,
  created_at timestamptz not null default now(),
  check (temp_min_c < temp_max_c),
  check (preferred_temp_c between temp_min_c and temp_max_c)
);

create table saved_windows (
  id bigint generated always as identity primary key,
  location_id bigint not null references locations(id) on delete cascade,
  profile_id bigint not null references activity_profiles(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  score real not null check (score between 0 and 100),
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (location_id, profile_id, starts_at)
);
create index saved_windows_recent on saved_windows (created_at desc);
