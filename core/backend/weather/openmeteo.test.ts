import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildUrl, parse } from './openmeteo.ts';

const body = {
  timezone: 'Europe/Lisbon',
  hourly: {
    time: [1796774400, 1796778000],
    temperature_2m_ecmwf_ifs025: [11.5, 11],
    precipitation_ecmwf_ifs025: [0, 0.2],
    wind_speed_10m_ecmwf_ifs025: [10, 12],
    wind_gusts_10m_ecmwf_ifs025: [20, 25],
    cloud_cover_ecmwf_ifs025: [10, null],
    temperature_2m_gfs_seamless: [null, null],
  },
};

test('parse builds one run per model that has data', () => {
  const result = parse(body);
  assert.equal(result.timezone, 'Europe/Lisbon');
  assert.deepEqual(result.runs.map(r => r.model), ['ecmwf_ifs025']);
  const run = result.runs[0]!;
  assert.equal(run.hours.length, 2);
  assert.equal(run.hours[1]!.precipitation_mm, 0.2);
  assert.equal(run.hours[1]!.cloud_cover_pct, null);
  assert.equal(run.hours[0]!.time.toISOString(), '2026-12-09T00:00:00.000Z');
});

test('the same forecast hashes the same, a changed one does not', () => {
  const first = parse(body).runs[0]!.hash;
  assert.equal(parse(structuredClone(body)).runs[0]!.hash, first);
  const changed = structuredClone(body);
  changed.hourly.temperature_2m_ecmwf_ifs025 = [11.6, 11];
  assert.notEqual(parse(changed).runs[0]!.hash, first);
});

test('parse rejects a malformed answer', () => {
  assert.throws(() => parse({ error: true }));
  assert.throws(() => parse(null));
});

test('the request asks for every model and unix times', () => {
  const url = new URL(buildUrl(38.7223, -9.1393));
  assert.equal(url.searchParams.get('timeformat'), 'unixtime');
  assert.match(url.searchParams.get('models')!, /ecmwf_ifs025,gfs_seamless,icon_seamless,gem_seamless/);
});

test('rejects empty or repeated hourly timestamps and a payload with no model values', () => {
  assert.throws(() => parse({ hourly: { time: [] } }));
  assert.throws(() => parse({ hourly: { time: [1796774400], temperature_2m_ecmwf_ifs025: [null] } }));
  assert.throws(() => parse({ ...body, hourly: { ...body.hourly, time: [1796774400, 1796774400] } }));
});
