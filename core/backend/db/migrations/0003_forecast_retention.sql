-- Bound long-running storage while keeping recent fetch-time history for drift.
create index forecast_runs_retention on forecast_runs (issued_at);
