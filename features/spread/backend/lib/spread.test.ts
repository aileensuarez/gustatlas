import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarize } from '../../../../core/backend/weather/series.ts';
import type { ConsensusHour } from '../../../../core/backend/weather/types.ts';
import { mostUncertain, spreadRows } from './spread.ts';

const hour = (time: string, temps: number[], gusts: number[], rain: number[]): ConsensusHour => ({
  time, models: temps.length, temperature_c: summarize(temps), wind_gust_kmh: summarize(gusts), precipitation_mm: summarize(rain),
  wind_speed_kmh: summarize([10, 10]), cloud_cover_pct: summarize([50, 50]),
});

test('rows carry min, max and spread', () => {
  const [row] = spreadRows([hour('2026-12-10T12:00:00Z', [10, 14], [20, 22], [0, 0])]);
  assert.deepEqual(row!.temperature, { min: 10, max: 14, spread: 4 });
  assert.equal(row!.level, 'high');
});

test('mostUncertain lists only disagreeing hours, worst first', () => {
  const rows = spreadRows([
    hour('2026-12-10T10:00:00Z', [10, 10.5], [20, 21], [0, 0]),
    hour('2026-12-10T11:00:00Z', [10, 12.5], [20, 21], [0, 0]),
    hour('2026-12-10T12:00:00Z', [10, 15], [20, 40], [0, 2]),
  ]);
  assert.deepEqual(mostUncertain(rows, 5).map(r => r.time), ['2026-12-10T12:00:00Z', '2026-12-10T11:00:00Z']);
  assert.equal(mostUncertain(rows, 1).length, 1);
});
