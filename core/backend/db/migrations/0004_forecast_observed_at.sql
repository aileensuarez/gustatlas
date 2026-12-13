-- Record when each model snapshot was last present in an upstream response.
-- Older snapshots remain available to history without claiming their coverage was rechecked.
alter table forecast_runs add column observed_at timestamptz;
