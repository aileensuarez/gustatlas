import { forecastIsStale } from '../../weather.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startOfHour, summarize } from './series.ts';

test('summarize reports min, max, median and spread', () => {
  assert.deepEqual(summarize([3, 1, 2]), { min: 1, max: 3, median: 2, spread: 2, count: 3 });
  assert.deepEqual(summarize([1, 2, 3, 10]), { min: 1, max: 10, median: 2.5, spread: 9, count: 4 });
});

test('summarize ignores missing values and returns null for none', () => {
  assert.deepEqual(summarize([null, 4, undefined]), { min: 4, max: 4, median: 4, spread: 0, count: 1 });
  assert.equal(summarize([null]), null);
  assert.equal(summarize([]), null);
});

test('startOfHour truncates to the UTC hour', () => {
  assert.equal(startOfHour(new Date('2026-12-09T10:47:12Z')).toISOString(), '2026-12-09T10:00:00.000Z');
});

import { uncertainty } from './series.ts';
import type { ConsensusHour } from './types.ts';

const hour = (over: Partial<ConsensusHour> = {}): ConsensusHour => ({
  time: '2026-12-10T12:00:00.000Z', models: 4,
  temperature_c: summarize([10, 10.5]), precipitation_mm: summarize([0, 0]), wind_speed_kmh: summarize([10, 12]),
  wind_gust_kmh: summarize([18, 20]), cloud_cover_pct: summarize([50, 60]), ...over,
});

test('uncertainty is low when models agree', () => assert.equal(uncertainty(hour()), 'low'));
test('uncertainty rises with temperature, wind and rain spread', () => {
  assert.equal(uncertainty(hour({ temperature_c: summarize([10, 15]) })), 'high');
  assert.equal(uncertainty(hour({ wind_speed_kmh: summarize([10, 19]) })), 'medium');
  assert.equal(uncertainty(hour({ precipitation_mm: summarize([0, 2]) })), 'high');
});
test('some models wet and some dry is a borderline rain call', () => {
  assert.equal(uncertainty(hour({ precipitation_mm: summarize([0, 0.4]) })), 'medium');
});

test('missing or single-model coverage is not considered agreement', () => {
  assert.equal(uncertainty(hour({ precipitation_mm: null })), 'limited');
  assert.equal(uncertainty(hour({ precipitation_mm: summarize([0]) })), 'limited');
});
test('freshness uses the last successful fetch', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  assert.equal(forecastIsStale({ lastSuccessfulAt: null }, now), true);
  assert.equal(forecastIsStale({ lastSuccessfulAt: '2026-12-10T08:59:00Z' }, now), true);
  assert.equal(forecastIsStale({ lastSuccessfulAt: '2026-12-10T11:00:00Z' }, now), false);
});
