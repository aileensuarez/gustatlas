import test from 'node:test';
import assert from 'node:assert/strict';
import { retentionDays } from './retention.ts';
test('retention defaults safely and stays bounded',()=>{ for(const v of [undefined,'','0','1','31','NaN','2.5'])assert.equal(retentionDays(v),7); for(const v of ['2','7','30'])assert.equal(retentionDays(v),Number(v)); });
