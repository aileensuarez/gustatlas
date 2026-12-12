import test from 'node:test';
import assert from 'node:assert/strict';
import { demoEnabled } from './demo.ts';

test('demo mode is the default when deployment settings are missing', () => {
  assert.equal(demoEnabled(undefined), true);
});
test('demo mode stays enabled for true or unrecognized settings', () => {
  for (const setting of ['true', '', 'typo', 'FALSE']) assert.equal(demoEnabled(setting), true);
});
test('shared database editing requires an explicit false', () => {
  assert.equal(demoEnabled('false'), false);
});
