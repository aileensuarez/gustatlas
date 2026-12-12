import test from 'node:test';
import assert from 'node:assert/strict';
import { LocationLookupError, requestNearbyPosition } from './geolocation.ts';

test('nearby position rounds coordinates and requests coarse, bounded lookup', async () => {
  const point = await requestNearbyPosition({ getCurrentPosition(ok, _fail, options) {
    assert.equal(options.enableHighAccuracy, false);
    assert.equal(options.timeout, 20_000);
    ok({ coords: { latitude: 36.72131, longitude: -4.42139 } });
  } });
  assert.deepEqual(point, { lat: 36.72, lon: -4.42 });
});
for (const [code, reason] of [[1, 'denied'], [2, 'unavailable'], [3, 'timeout']] as const) {
  test(`browser location error ${code} is reported as ${reason}`, async () => {
    await assert.rejects(requestNearbyPosition({ getCurrentPosition(_ok, fail) { fail({ code }); } }), error => error instanceof LocationLookupError && error.reason === reason);
  });
}
test('unsupported browsers get an explicit failure', async () => {
  await assert.rejects(requestNearbyPosition(), error => error instanceof LocationLookupError && error.reason === 'unsupported');
});
test('invalid provider coordinates are rejected', async () => {
  await assert.rejects(requestNearbyPosition({ getCurrentPosition(ok) { ok({ coords: { latitude: NaN, longitude: 0 } }); } }), error => error instanceof LocationLookupError && error.reason === 'unavailable');
});
