import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readRules } from './rules.ts';
import type { Rules } from './score.ts';

const base: Rules = { maxWindKmh: 25, maxGustKmh: 40, maxPrecipMm: 0.2, tempMinC: 4, tempMaxC: 22, preferredTempC: 12, maxCloudPct: null, light: 'day' };

test('missing fields keep the base values', () => assert.deepEqual(readRules({}, base), base));

test('overrides apply, with decimal commas and a cloud limit', () => {
  const rules = readRules({ wind: '18', rain: '0,5', cloud: '30', light: 'night' }, base) as Rules;
  assert.equal(rules.maxWindKmh, 18);
  assert.equal(rules.maxPrecipMm, 0.5);
  assert.equal(rules.maxCloudPct, 30);
  assert.equal(rules.light, 'night');
});

test('bad input is refused with a message', () => {
  assert.equal(typeof readRules({ wind: 'abc' }, base), 'string');
  assert.equal(typeof readRules({ wind: '9999' }, base), 'string');
  assert.equal(typeof readRules({ tmin: '30' }, base), 'string');
  assert.equal(typeof readRules({ tpref: '40' }, base), 'string');
  assert.equal(typeof readRules({ wind: '30', gust: '20' }, base), 'string');
  assert.equal(typeof readRules({ light: 'dusk' }, base), 'string');
});
