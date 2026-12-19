import * as THREE from 'three';

// A fixed default visitor, not the future character customization system.
// The model faces local +Z, matching the movement controller.
export function createVisitor() {
  const group = new THREE.Group();
  group.name = 'visitor';
  const material = color => new THREE.MeshStandardMaterial({color, roughness: .88});
  const skin = material('#bf8967');
  const shirt = material('#f1ede2');
  const pants = material('#373a3c');
  const shoes = material('#858a89');
  const sole = material('#c9cac3');
  const hair = material('#171819');
  const face = material('#342723');
  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const ellipsoid = (parent, name, material, position, scale) => {
    const part = new THREE.Mesh(sphere, material);
    part.name = name;
    part.position.set(...position);
    part.scale.set(...scale);
    part.castShadow = true;
    part.receiveShadow = true;
    parent.add(part);
    return part;
  };

  // A gently tapered, rounded T-shirt rather than a rectangular torso.
  const outline = [[0,0],[.28,0],[.34,.05],[.36,.18],[.37,.48],[.41,.68],[.39,.76],[.30,.80],[0,.80]];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(outline.map(([x,y])=>new THREE.Vector2(x,y)), 24), shirt);
  torso.name='rounded-torso'; torso.position.y=.91; torso.scale.z=.62;
  torso.castShadow=true; torso.receiveShadow=true; group.add(torso);
  ellipsoid(group, 'neck', skin, [0,1.74,0], [.13,.14,.12]);
  ellipsoid(group, 'head', skin, [0,2.02,0], [.30,.34,.27]);
  // Scalp, back and side locks read as medium-length hair without hiding the face.
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1,20,12,0,Math.PI*2,0,1.34),hair);
  cap.name='hair-cap'; cap.position.set(0,2.04,-.015); cap.scale.set(.315,.35,.28); cap.castShadow=true; group.add(cap);
  ellipsoid(group,'hair-back',hair,[0,1.99,-.19],[.29,.30,.12]);
  for (const side of [-1,1]) {
    ellipsoid(group,'hair-side',hair,[side*.265,2.04,-.035],[.065,.25,.19]);
    ellipsoid(group,'ear',skin,[side*.295,2.00,.015],[.055,.08,.045]);
    ellipsoid(group,'eye',face,[side*.112,2.065,.245],[.027,.038,.018]);
    const eyebrow=ellipsoid(group,'eyebrow',hair,[side*.112,2.145,.224],[.065,.012,.016]);
    eyebrow.rotation.z=side*.08;
  }
  // A few soft overlapping locks provide texture rather than a flat cap.
  for (const [x,y,z,angle] of [[-.19,2.25,.17,-.18],[-.07,2.27,.20,-.12],[.06,2.28,.20,.12],[.18,2.27,.16,.22]]) {
    const lock=ellipsoid(group,'hair-fringe',hair,[x,y,z],[.095,.075,.075]); lock.rotation.z=angle;
  }
  ellipsoid(group,'nose',skin,[0,2.015,.278],[.045,.055,.035]);
  const smileCurve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.073,1.955,.257),new THREE.Vector3(0,1.925,.284),new THREE.Vector3(.073,1.955,.257));
  const smile=new THREE.Mesh(new THREE.TubeGeometry(smileCurve,12,.008,6,false),face);
  smile.name='smile'; group.add(smile);

  function arm(side) {
    const pivot=new THREE.Group(); pivot.name=side<0?'left-arm':'right-arm';
    pivot.position.set(side*.43,1.60,0);group.add(pivot);
    ellipsoid(pivot,'sleeve',shirt,[side*.025,-.12,0],[.145,.21,.15]);
    ellipsoid(pivot,'forearm',skin,[side*.035,-.37,0],[.095,.24,.105]);
    ellipsoid(pivot,'hand',skin,[side*.035,-.59,.015],[.11,.13,.105]);
    return pivot;
  }
  function leg(side) {
    const pivot=new THREE.Group(); pivot.name=side<0?'left-leg':'right-leg';
    pivot.position.set(side*.19,.98,0);group.add(pivot);
    ellipsoid(pivot,'trouser-leg',pants,[0,-.43,0],[.155,.46,.16]);
    ellipsoid(pivot,'shoe-sole',sole,[0,-.89,.07],[.16,.065,.25]);
    ellipsoid(pivot,'sneaker',shoes,[0,-.84,.07],[.155,.10,.245]);
    return pivot;
  }
  return {group,leftArm:arm(-1),rightArm:arm(1),leftLeg:leg(-1),rightLeg:leg(1)};
}
