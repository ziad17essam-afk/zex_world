import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createVisitor } from '../src/visitor.js';
import { createNameLabel, validateVisitorName } from '../src/visitor-name.js';

test('visitor has a rounded human form, features, casual clothes and articulated limbs', () => {
  const {group,leftArm,rightArm,leftLeg,rightLeg}=createVisitor();
  const torso=group.getObjectByName('rounded-torso');
  assert.equal(torso.geometry.type, 'LatheGeometry');
  assert.ok(group.getObjectByName('head').isMesh);
  assert.ok(group.getObjectByName('eye').isMesh);
  assert.ok(group.getObjectByName('eyebrow').isMesh);
  assert.ok(group.getObjectByName('nose').isMesh);
  assert.ok(group.getObjectByName('smile').isMesh);
  assert.ok(group.getObjectByName('hair-cap').isMesh);
  assert.equal(torso.material.color.getHexString(), 'f1ede2');
  assert.equal(leftLeg.getObjectByName('trouser-leg').material.color.getHexString(), '373a3c');
  assert.ok(leftArm.getObjectByName('hand'));
  assert.ok(rightArm.getObjectByName('hand'));
  assert.ok(leftLeg.getObjectByName('sneaker'));
  assert.ok(rightLeg.getObjectByName('sneaker'));
  assert.ok([leftArm,rightArm,leftLeg,rightLeg].every(p=>p.parent===group));
});

test('temporary names are validated and retain international text', () => {
  assert.equal(validateVisitorName('   ').error, 'Please enter a visitor name.');
  assert.equal(validateVisitorName('  زيد  علي  ').name, 'زيد علي');
  assert.equal(validateVisitorName('Ada 👩‍💻').name, 'Ada 👩‍💻');
  assert.equal(validateVisitorName('a'.repeat(24)).error, '');
  assert.match(validateVisitorName('a'.repeat(25)).error, /24/);
  assert.equal(validateVisitorName('<b>Ada</b>').name, '<b>Ada</b>');
});

test('name label draws outlined white text without a background and faces camera', () => {
  const calls=[];
  const ctx={clearRect:(...a)=>calls.push(['clear',...a]),measureText:s=>({width:s.length*20}),strokeText:(...a)=>calls.push(['stroke',...a]),fillText:(...a)=>calls.push(['fill',...a])};
  const canvas={getContext:()=>ctx};
  const {sprite,setName}=createNameLabel(canvas);
  assert.ok(sprite instanceof THREE.Sprite);
  assert.equal(sprite.visible,false);
  setName('<b>Ada</b>');
  assert.equal(sprite.visible,true);
  assert.equal(ctx.fillStyle,'#fff');
  assert.equal(ctx.strokeStyle,'rgba(22,25,23,.9)');
  assert.deepEqual(calls.map(c=>c[0]),['clear','stroke','fill']);
  assert.equal(calls.at(-1)[1],'<b>Ada</b>');
});
