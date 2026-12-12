import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPlace } from './place.ts';

test('readPlace accepts text or numbers and trims', () => {
  assert.deepEqual(readPlace({ name: '  Porto  ', latitude: '41,1496', longitude: -8.6109 }), { name: 'Porto', country: null, latitude: 41.1496, longitude: -8.6109 });
});

test('readPlace refuses bad input with a message', () => {
  assert.equal(typeof readPlace({ name: '', latitude: 1, longitude: 1 }), 'string');
  assert.equal(typeof readPlace({ name: 'x', latitude: 91, longitude: 1 }), 'string');
  assert.equal(typeof readPlace({ name: 'x', latitude: 1, longitude: 'abc' }), 'string');
  assert.equal(typeof readPlace({ name: 'x', latitude: NaN, longitude: 1 }), 'string');
});
