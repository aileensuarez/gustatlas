-- Locations, forecast snapshots and their hourly values.
create table locations (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(name) between 1 and 80),
  country text,
  latitude numeric(8,5) not null check (latitude between -90 and 90),
  longitude numeric(8,5) not null check (longitude between -180 and 180),
  timezone text,
  is_seed boolean not null default false,
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  unique (latitude, longitude)
);

-- One run = one model's forecast as it stood when fetched. A fetch that changes nothing adds no run.
create table forecast_runs (
  id bigint generated always as identity primary key,
  location_id bigint not null references locations(id) on delete cascade,
  model text not null check (model ~ '^[a-z0-9_]+$'),
  issued_at timestamptz not null,
  payload_hash text not null,
  unique (location_id, model, issued_at)
);
create index forecast_runs_latest on forecast_runs (location_id, model, issued_at desc);

create table hourly_forecasts (
  run_id bigint not null references forecast_runs(id) on delete cascade,
  target_time timestamptz not null,
  temperature_c real,
  precipitation_mm real,
  wind_speed_kmh real,
  wind_gust_kmh real,
  cloud_cover_pct real,
  primary key (run_id, target_time)
);
create index hourly_forecasts_target on hourly_forecasts (target_time);
