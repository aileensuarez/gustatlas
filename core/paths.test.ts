import test from 'node:test';
import assert from 'node:assert/strict';
import { withBase } from './paths.ts';
test('standalone URLs stay unchanged',()=>assert.equal(withBase('/locations?q=Spain',''),'/locations?q=Spain'));
test('mounted navigation and queries stay under the mount',()=>assert.equal(withBase('/windows?profile=running','/atlas'),'/atlas/windows?profile=running'));
test('external, fragment and already mounted links are preserved',()=>{for(const p of ['https://example.com/','#content','//example.com/','/atlas/locations','/atlas?x=1'])assert.equal(withBase(p,'/atlas'),p)});
test('a similarly named path is not mistaken for the mount',()=>assert.equal(withBase('/atlas-other','/atlas'),'/atlas/atlas-other'));
