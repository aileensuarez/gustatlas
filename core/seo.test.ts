import test from 'node:test';
import assert from 'node:assert/strict';
import { allowsIndexing } from './seo.ts';

test('local preview origins are never indexable, even in public mode', () => {
  for (const host of ['localhost', '127.0.0.1', '0.0.0.0', '[::1]', 'gustatlas.test', 'demo.localhost']) {
    assert.equal(allowsIndexing(`http://${host}:5196`, 'public'), false);
  }
});
test('private staging stays excluded on a public hostname', () => {
  assert.equal(allowsIndexing('https://weather.example.org', 'private'), false);
});
test('public production supports a project subpath', () => {
  assert.equal(allowsIndexing('https://codigoai.dev/projects/gustatlas', 'public'), true);
});
