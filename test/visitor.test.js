import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createVisitor } from '../src/visitor.js';
import { groundedWalkOffset } from '../src/walk-cycle.js';
import { createNameLabel, validateVisitorName } from '../src/visitor-name.js';

test('visitor has a rounded human form, features, casual clothes and articulated limbs', () => {
  const {group,upperBody,leftArm,rightArm,leftLeg,rightLeg}=createVisitor();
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
  assert.ok([leftArm,rightArm].every(p=>p.parent===upperBody));
  assert.ok([leftLeg,rightLeg].every(p=>p.parent===group));
  assert.equal(upperBody.parent,group);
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


test('default visitor stands on the ground with reasonable geometry budget', () => {
  const {group} = createVisitor();
  group.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(group);
  assert.ok(bounds.min.y > -.03 && bounds.min.y < .06, `foot level: ${bounds.min.y}`);
  assert.ok(bounds.max.y > 2.2 && bounds.max.y < 2.5, `height: ${bounds.max.y}`);
  let triangles=0, shadowMeshes=0;
  group.traverse(part=>{
    if(!part.isMesh)return;
    triangles+=(part.geometry.index?.count ?? part.geometry.attributes.position.count)/3;
    if(part.castShadow)shadowMeshes++;
  });
  assert.ok(triangles < 40000, `triangles: ${triangles}`);
  assert.ok(shadowMeshes < 40, `shadow-casting meshes: ${shadowMeshes}`);
});


test('walking compensation keeps at least one shoe close to the ground', () => {
  const {group,leftLeg,rightLeg}=createVisitor();
  const vertex=new THREE.Vector3();
  for(const swing of [0,.1,.2,.3,.4,.5,.6,.65]) {
    leftLeg.rotation.x=swing;rightLeg.rotation.x=-swing;
    group.position.y=-groundedWalkOffset(swing);
    group.updateMatrixWorld(true);
    let lowest=Infinity;
    for(const leg of [leftLeg,rightLeg]) leg.traverse(part=>{
      if(!['shoe-sole','sneaker','shoe-toe'].includes(part.name))return;
      const positions=part.geometry.attributes.position;
      for(let i=0;i<positions.count;i++){
        vertex.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld);
        lowest=Math.min(lowest,vertex.y);
      }
    });
    assert.ok(lowest>-.01 && lowest<.035, `shoe height ${lowest} at swing ${swing}`);
  }
});
