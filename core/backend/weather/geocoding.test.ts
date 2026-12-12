import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCities, readCitySearch } from './geocoding.ts';

test('city searches have bounded normalized input', () => {
  assert.equal(readCitySearch('  Granada,   Spain  '), 'Granada, Spain');
  for (const raw of ['', 'a', 'x'.repeat(81), [], null]) assert.equal(readCitySearch(raw), null);
});
test('search results retain coordinates and region for disambiguation', () => {
  assert.deepEqual(parseCities({ results: [{ name: 'Granada', country: 'Spain', admin1: 'Andalusia', latitude: 37.18817, longitude: -3.60667 }] }), [
    { name: 'Granada', country: 'Spain', region: 'Andalusia', latitude: 37.18817, longitude: -3.60667 },
  ]);
});
test('malformed provider results are rejected, not turned into coordinate zero', () => {
  assert.deepEqual(parseCities({ results: [{ name: 'Nowhere', latitude: '', longitude: null }, { name: 'Bad', latitude: 91, longitude: 0 }, null] }), []);
  assert.deepEqual(parseCities({}), []);
});
test('city responses are bounded to eight results', () => {
  assert.equal(parseCities({ results: Array.from({ length: 20 }, (_, i) => ({ name: `City ${i}`, latitude: 1, longitude: 1 })) }).length, 8);
});
