import assert from 'node:assert/strict';
import { test } from 'node:test';
import { summarize } from '../../../../core/backend/weather/series.ts';
import type { ConsensusHour } from '../../../../core/backend/weather/types.ts';
import { sunElevation } from './daylight.ts';
import { findWindows, scoreHour, type HourScore, type Rules } from './score.ts';

const lisbon = { latitude: 38.7223, longitude: -9.1393 };
const rules: Rules = { maxWindKmh: 25, maxGustKmh: 40, maxPrecipMm: 0.2, tempMinC: 4, tempMaxC: 22, preferredTempC: 12, maxCloudPct: null, light: 'any' };

const hour = (time: string, over: { t?: number[]; wind?: number[]; gust?: number[]; rain?: number[] } = {}): ConsensusHour => ({
  time, models: 4, temperature_c: summarize(over.t ?? [12, 12]), wind_speed_kmh: summarize(over.wind ?? [8, 9]),
  wind_gust_kmh: summarize(over.gust ?? [14, 15]), precipitation_mm: summarize(over.rain ?? [0, 0]), cloud_cover_pct: summarize([40, 50]),
});

test('sun is up at noon and down at midnight in Lisbon in December', () => {
  const noon = sunElevation(new Date('2026-12-09T12:30:00Z'), lisbon.latitude, lisbon.longitude);
  assert.ok(noon > 26 && noon < 31, `noon elevation ${noon}`);
  assert.ok(sunElevation(new Date('2026-12-09T00:30:00Z'), lisbon.latitude, lisbon.longitude) < -20);
});

test('calm, dry, mild hour scores high; a gale scores low and names wind', () => {
  assert.ok(scoreHour(hour('2026-12-10T12:00:00Z'), rules, lisbon).score >= 90);
  const gale = scoreHour(hour('2026-12-10T12:00:00Z', { wind: [45, 50], gust: [70, 80] }), rules, lisbon);
  assert.ok(gale.score < 20);
  assert.ok(gale.limit === 'wind' || gale.limit === 'gusts');
});

test('rain tolerance of zero turns any rain into a bad hour', () => {
  const strict = { ...rules, maxPrecipMm: 0 };
  assert.ok(scoreHour(hour('2026-12-10T12:00:00Z'), strict, lisbon).score >= 90);
  assert.ok(scoreHour(hour('2026-12-10T12:00:00Z', { rain: [0, 0.5] }), strict, lisbon).score < 70);
});

test('a night-only profile scores daytime hours zero', () => {
  const stars = scoreHour(hour('2026-12-10T12:00:00Z'), { ...rules, light: 'night' }, lisbon);
  assert.equal(stars.score, 0);
  assert.equal(stars.limit, 'light');
});

test('model disagreement lowers the score', () => {
  const calm = scoreHour(hour('2026-12-10T12:00:00Z'), rules, lisbon).score;
  const unsure = scoreHour(hour('2026-12-10T12:00:00Z', { t: [10, 16] }), rules, lisbon);
  assert.ok(unsure.score < calm);
  assert.equal(unsure.level, 'high');
});

test('findWindows joins consecutive good hours and ranks by score', () => {
  const at = (h: number, score: number): HourScore => ({ time: `2026-12-10T${String(h).padStart(2, '0')}:00:00.000Z`, score, limit: null, level: 'low' });
  const found = findWindows([at(8, 90), at(9, 80), at(10, 30), at(11, 95), at(12, 95), at(13, 95), at(15, 99)], { minScore: 60, minHours: 2, top: 5 });
  assert.deepEqual(found.map(w => [Number(w.start.slice(11, 13)), w.hours, w.score]), [[11, 3, 95], [8, 2, 85]]);
  assert.equal(found[0]!.end, '2026-12-10T14:00:00.000Z');
});

test('outdoor windows require enough data and honor the highest model wind and precipitation', () => {
  const now = '2026-12-10T12:00:00Z';
  assert.equal(scoreHour({ ...hour(now), precipitation_mm: null }, rules, lisbon).limit, 'coverage');
  assert.equal(scoreHour(hour(now, { wind: [5, 6, 8, 40] }), rules, lisbon).score, 0);
  assert.equal(scoreHour(hour(now, { rain: [0, 0, 0, 0.4] }), rules, lisbon).score, 0);
});
