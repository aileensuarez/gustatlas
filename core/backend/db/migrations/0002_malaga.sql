-- Add Málaga for existing installations, whose initial seed has already run.
insert into locations (slug, name, country, latitude, longitude, timezone, is_seed)
values ('malaga', 'Málaga', 'Spain', 36.7213, -4.4214, 'Europe/Madrid', true)
on conflict do nothing;
