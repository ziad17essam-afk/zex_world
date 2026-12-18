import test from 'node:test';
import assert from 'node:assert/strict';
import { createWalkCycle } from '../src/walk-cycle.js';

test('idle starts still and walking produces a visible gait', () => {
  const walk = createWalkCycle();
  assert.deepEqual(walk(0, 1 / 60), { swing: 0, bob: 0 });
  let biggestSwing = 0;
  for (let i = 0; i < 60; i++) biggestSwing = Math.max(biggestSwing, Math.abs(walk(5 / 60, 1 / 60).swing));
  assert.ok(biggestSwing > 0.5);
});

test('gait settles when movement stops, including when blocked or paused', () => {
  const walk = createWalkCycle();
  for (let i = 0; i < 30; i++) walk(5 / 60, 1 / 60);
  let result;
  for (let i = 0; i < 60; i++) result = walk(0, 1 / 60);
  assert.ok(Math.abs(result.swing) < 0.001);
  assert.ok(result.bob < 0.001);
});
