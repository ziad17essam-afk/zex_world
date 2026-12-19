import test from 'node:test';
import assert from 'node:assert/strict';
import { storefronts, plazaFeature, isNeighborhoodFeatureBlocked } from '../src/neighborhood-layout.js';

test('closed shop shells and plaza feature have collision, while routes remain open', () => {
  for (const shop of storefronts) {
    assert.equal(isNeighborhoodFeatureBlocked(shop.x, shop.z), true);
    assert.equal(isNeighborhoodFeatureBlocked(shop.x, shop.z - 8), false);
  }
  assert.equal(isNeighborhoodFeatureBlocked(plazaFeature.x, plazaFeature.z), true);
  assert.equal(isNeighborhoodFeatureBlocked(40, 15), false);
  assert.equal(isNeighborhoodFeatureBlocked(60, 19, 1.4), true);
});
