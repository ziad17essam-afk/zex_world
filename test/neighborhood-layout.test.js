import test from 'node:test';
import assert from 'node:assert/strict';
import { bounds, houses, home, storefronts, plazaFeature, isBlocked, isInsideHome } from '../src/neighborhood-layout.js';

test('the enlarged prototype contains its existing buildings within walkable bounds', () => {
  for (const place of [...houses, ...storefronts]) {
    assert.ok(Math.abs(place.x) + 7 < bounds.x);
    assert.ok(Math.abs(place.z) + 6 < bounds.z);
  }
  assert.ok(bounds.x > 80 && bounds.z > 48);
});

test('closed shells and the plaza feature block movement while routes remain open', () => {
  for (const shop of storefronts) {
    assert.equal(isBlocked(shop.x, shop.z), true);
    assert.equal(isBlocked(shop.x, shop.z - 8), false);
  }
  assert.equal(isBlocked(plazaFeature.x, plazaFeature.z), true);
  assert.equal(isBlocked(plazaFeature.x, plazaFeature.z - 4, true), true);
  for (const house of houses.filter(h => !h.home)) assert.equal(isBlocked(house.x, house.z), true);
});

test('home doorway remains usable and the inside check follows the moved house', () => {
  assert.equal(isBlocked(home.x, home.z - 5), false);
  assert.equal(isBlocked(home.x, home.z - 5, true), true);
  assert.equal(isBlocked(home.x + 3, home.z - 5), true);
  assert.equal(isInsideHome(home.x, home.z), true);
  assert.equal(isInsideHome(home.x, home.z - 6), false);
});


test('the doorway stays clear from outside to the home interior', () => {
  for(let z=home.z-7;z<=home.z-2;z+=.1) assert.equal(isBlocked(home.x,z),false,`center of doorway at ${z}`);
  assert.equal(isBlocked(home.x+1.1,home.z-5),true);
  assert.equal(isBlocked(home.x+9,16),false); // visitor spawn
});
