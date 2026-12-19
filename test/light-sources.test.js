import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureLighting } from '../src/light-sources.js';

test('every fixture has a fixed light with no dependence on visitor position', () => {
  const sources=[
    {x:-100,y:5,z:2,intensity:46,range:23},
    {x:0,y:4,z:0,intensity:24,range:15},
    {x:100,y:5,z:-2,intensity:46,range:23},
  ];
  const lighting=createFixtureLighting(sources);
  assert.equal(lighting.lights.length,sources.length);
  lighting.setNight(1);
  assert.equal(lighting.group.visible,true);
  assert.deepEqual(lighting.lights.map(light=>light.intensity),[46,24,46]);
  assert.deepEqual(lighting.lights.map(light=>light.position.x),[-100,0,100]);
  assert.ok(lighting.lights.every(light=>light.castShadow===false));
  // Moving an unrelated visitor cannot select, remove, or move a fixture.
  const visitor={x:-100};
  visitor.x=100;
  lighting.setNight(1);
  assert.deepEqual(lighting.lights.map(light=>light.intensity),[46,24,46]);
  assert.deepEqual(lighting.lights.map(light=>light.position.x),[-100,0,100]);
  lighting.setNight(.5);
  assert.deepEqual(lighting.lights.map(light=>light.intensity),[23,12,23]);
  lighting.setNight(0);
  assert.equal(lighting.group.visible,false);
  assert.ok(lighting.lights.every(light=>light.intensity===0));
});
