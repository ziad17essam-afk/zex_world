import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createLightEffects } from '../src/light-effects.js';

test('all fixtures retain distant glow independently of the nearby light pool', () => {
  const fixtures=[{x:0,y:5,z:0,poolY:.2},{x:100,y:4,z:0,poolY:.3}];
  const effects=createLightEffects(fixtures,new THREE.Texture());
  const camera=new THREE.PerspectiveCamera();
  effects.setNight(1); effects.faceCamera(camera);
  assert.equal(effects.group.visible,true);
  assert.equal(effects.pools.count,2);
  assert.equal(effects.halos.count,2);
  const matrix=new THREE.Matrix4(), position=new THREE.Vector3();
  effects.pools.getMatrixAt(1,matrix); position.setFromMatrixPosition(matrix);
  assert.equal(position.x,100);
  effects.halos.getMatrixAt(1,matrix); position.setFromMatrixPosition(matrix);
  assert.equal(position.x,100);
  assert.ok(effects.pools.material.opacity>0);
  effects.setNight(0);
  assert.equal(effects.group.visible,false);
  assert.equal(effects.pools.material.opacity,0);
});
