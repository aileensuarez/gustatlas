import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { RunHour } from '../../../../core/backend/weather/types.ts';
import { biggest, changes, runSummaries, trace } from './drift.ts';

const row = (issuedAt: string, time: string, temperature_c: number | null, model: RunHour['model'] = 'ecmwf_ifs025'): RunHour => ({
  model, issuedAt, time, temperature_c, precipitation_mm: 0, wind_speed_kmh: 5, wind_gust_kmh: 9, cloud_cover_pct: 10,
});
const now = new Date('2026-12-10T06:00:00Z');
const target = '2026-12-11T12:00:00.000Z';

test('a target forecast by two runs shows how it moved', () => {
  const found = changes([row('2026-12-09T06:00:00.000Z', target, 10), row('2026-12-10T06:00:00.000Z', target, 13)], 'temperature_c', 72, now);
  assert.equal(found.length, 1);
  assert.equal(found[0]!.delta, 3);
  assert.equal(found[0]!.runs, 2);
});

test('one run, or a run issued after the hour, is not drift', () => {
  assert.equal(changes([row('2026-12-09T06:00:00.000Z', target, 10)], 'temperature_c', 72, now).length, 0);
  assert.equal(changes([row('2026-12-09T06:00:00.000Z', target, 10), row('2026-12-12T06:00:00.000Z', target, 20)], 'temperature_c', 72, now).length, 0);
});

test('biggest orders by size of change, either direction', () => {
  const list = changes([
    row('2026-12-09T06:00:00.000Z', target, 10), row('2026-12-10T06:00:00.000Z', target, 11),
    row('2026-12-09T06:00:00.000Z', target, 10, 'gfs_seamless'), row('2026-12-10T06:00:00.000Z', target, 6, 'gfs_seamless'),
  ], 'temperature_c', 72, now);
  assert.deepEqual(biggest(list, 1).map(c => c.model), ['gfs_seamless']);
});

test('summaries count distinct runs and trace lists them oldest first', () => {
  const rows = [row('2026-12-10T06:00:00.000Z', target, 13), row('2026-12-09T06:00:00.000Z', target, 10), row('2026-12-09T06:00:00.000Z', '2026-12-11T13:00:00.000Z', 9)];
  assert.equal(runSummaries(rows)[0]!.runs, 2);
  assert.deepEqual(trace(rows, 'temperature_c', target)[0]!.points.map(p => p.value), [10, 13]);
});
