import test from 'node:test';
import assert from 'node:assert/strict';
import { cairoMinutes, lightingAt } from '../src/daylight.js';

test('world clock follows Cairo civil time including daylight saving', () => {
  assert.equal(cairoMinutes(new Date('2026-01-15T04:00:00Z')), 360);
  assert.equal(cairoMinutes(new Date('2026-07-15T03:00:00Z')), 360);
  assert.equal(cairoMinutes(new Date('2026-07-15T15:00:00Z')), 1080);
});

test('fixed sunrise and sunset and readable night lighting', () => {
  for (const minute of [360, 1080]) {
    const { a, b, t } = lightingAt(minute);
    const elevation = a.elevation + (b.elevation - a.elevation) * t;
    assert.equal(elevation, 0.12);
  }
  const midnight = lightingAt(0);
  assert.equal(midnight.a.night, 1);
  assert.ok(midnight.a.hemiPower > 0);
  assert.deepEqual(lightingAt(-1), lightingAt(1439));
});
