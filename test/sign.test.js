import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createReadableSign } from '../src/sign.js';

test('sign text has a separate correctly oriented front face for each side', () => {
  const sign = createReadableSign(new THREE.Texture(), 4, 1);
  assert.equal(sign.children.length, 2);
  assert.equal(sign.children[0].rotation.y, 0);
  assert.equal(sign.children[1].rotation.y, Math.PI);
  for (const face of sign.children) assert.equal(face.material.side, THREE.FrontSide);
  assert.ok(sign.children[0].position.z > 0 && sign.children[1].position.z < 0);
});
