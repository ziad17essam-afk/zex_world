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

import { createWorldClock, parseClockInput, clockInputValue, formatClock, celestialAt } from '../src/daylight.js';

test('Cairo daylight-saving transitions follow the actual time-zone rules', () => {
  assert.equal(cairoMinutes(new Date('2026-04-23T21:59:00Z')), 23*60+59);
  assert.equal(cairoMinutes(new Date('2026-04-23T22:00:00Z')), 60);
  assert.equal(cairoMinutes(new Date('2026-10-29T20:59:00Z')), 23*60+59);
  assert.equal(cairoMinutes(new Date('2026-10-29T21:00:00Z')), 23*60);
});

test('preview runs at normal speed, crosses midnight, and can return to Cairo', () => {
  let now = Date.parse('2026-01-15T04:00:00Z');
  const clock = createWorldClock(() => now);
  assert.equal(clock.minutes(), 360);
  clock.setPreview(1439);
  now += 90000;
  assert.equal(clock.minutes(), .5);
  assert.equal(clock.isPreview(), true);
  clock.useCairo();
  assert.equal(clock.minutes(), 361.5);
  assert.equal(clock.isPreview(), false);
  assert.throws(() => clock.setPreview(1440), RangeError);
});

test('time input rejects invalid values and displays midnight and noon correctly', () => {
  assert.equal(parseClockInput('06:00'), 360);
  assert.equal(parseClockInput('23:59'), 1439);
  for (const invalid of ['', '24:00', '12:60', '6:00']) assert.equal(parseClockInput(invalid), null);
  assert.equal(formatClock(0), '12:00 AM');
  assert.equal(formatClock(720), '12:00 PM');
  assert.equal(clockInputValue(1439.9), '23:59');
});

test('sun and moon arcs cross the horizon at the fixed game times', () => {
  assert.equal(celestialAt(360).daytime, true);
  assert.equal(celestialAt(360).y, 0);
  assert.equal(celestialAt(1080).daytime, false);
  assert.equal(celestialAt(1080).y, 0);
  assert.ok(celestialAt(720).y > 0.9);
  assert.ok(celestialAt(0).y > 0.9);
});
