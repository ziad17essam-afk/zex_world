import test from 'node:test';
import assert from 'node:assert/strict';
import { createObstacleRegistry, carContains, carFootprint, findCarExit } from '../src/collision.js';

test('solid objects block movement, with padding and rotated footprints', () => {
  const world=createObstacleRegistry();
  world.addCircle(2,3,.35); world.addRectangle(10,0,4,2,Math.PI/2);
  assert.equal(world.blocks(2,3,.3),true);
  assert.equal(world.blocks(2.6,3,.3),true);
  assert.equal(world.blocks(3,3,.3),false);
  assert.equal(world.blocks(10,1.8,.3),true);
  assert.equal(world.blocks(11.5,0,.3),false);
});

test('car collision follows the car rotation and includes its corners', () => {
  const position={x:0,z:0};
  assert.equal(carContains(0,2,position,0),true);
  assert.equal(carContains(2,0,position,0),false);
  assert.equal(carContains(2,0,position,Math.PI/2),true);
  const points=carFootprint(position,0);
  assert.ok(points.some(p=>p.x===1.4 && p.z===2.5));
});

test('car exit selects a clear in-bounds side, or returns null', () => {
  const bounds={x:10,z:10},car={x:0,z:0};
  const exit=findCarExit(car,0,(x)=>x>0,bounds);
  assert.ok(exit.x<0);
  assert.equal(findCarExit(car,0,()=>true,bounds),null);
  assert.equal(findCarExit({x:10,z:10},0,()=>true,bounds),null);
});


test('the full car footprint detects poles and rectangles between sample points', () => {
  const world=createObstacleRegistry();
  world.addCircle(.65,1.25,.14);
  assert.equal(world.overlapsRectangle(0,0,2.8,5,0),true);
  assert.equal(world.overlapsRectangle(10,0,2.8,5,0),false);
  const planters=createObstacleRegistry();
  planters.addRectangle(2.2,0,1.2,1.2,Math.PI/4);
  assert.equal(planters.overlapsRectangle(0,0,2.8,5,0),true);
  assert.equal(planters.overlapsRectangle(0,0,2.8,5,Math.PI/2),true);
  assert.equal(planters.overlapsRectangle(-5,0,2.8,5,Math.PI/2),false);
});
