import test from 'node:test';
import assert from 'node:assert/strict';
import { nearestLightSources } from '../src/light-sources.js';

test('limited lights follow the nearest actual fixtures', () => {
  const sources=[{x:40,y:5,z:0,id:'far'},{x:3,y:3,z:0,id:'near'},{x:9,y:5,z:0,id:'middle'}];
  assert.deepEqual(nearestLightSources(sources,{x:0,y:0,z:0},2,20).map(s=>s.id), ['near','middle']);
  assert.deepEqual(sources.map(s=>s.id), ['far','near','middle']);
  assert.equal(nearestLightSources(sources,{x:100,y:0,z:0}).length, 0);
});
