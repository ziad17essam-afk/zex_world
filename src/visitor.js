import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// A single, fixed default visitor. The figure faces +Z, as the movement controller does.
export function createVisitor() {
  const group = new THREE.Group();
  group.name = 'visitor';
  const material = (color, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: .88, ...extra});
  const skin = material('#bd8665');
  const skinWarm = material('#a96f56');
  const shirt = material('#f1ede2');
  const shirtDetail = material('#ddd9ce');
  const pants = material('#373a3c');
  const pantsDetail = material('#494c4e');
  const shoes = material('#858a89');
  const sole = material('#c9cac3');
  const shoeDetail = material('#d5d7d2');
  const hair = material('#19191b');
  const hairDetail = material('#29292b');
  const eyebrowMaterial = material('#30241f');
  const eyeWhite = material('#f3eadd');
  const iris = material('#3d3028');
  const pupil = material('#181615');
  const catchlight = new THREE.MeshBasicMaterial({color:'#fff9f0'});
  const sphere = new THREE.SphereGeometry(1, 20, 14);

  function mesh(parent, name, geometry, surface, position=[0,0,0]) {
    const part = new THREE.Mesh(geometry, surface);
    part.name=name; part.position.set(...position); part.castShadow=true; part.receiveShadow=true;
    parent.add(part); return part;
  }
  function oval(parent, name, surface, position, scale) {
    const part=mesh(parent,name,sphere,surface,position);
    part.scale.set(...scale); return part;
  }
  // Drawn seams are tiny physical curves, not image textures or text.
  function line(parent,name,surface,points,radius=.006) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return mesh(parent,name,new THREE.TubeGeometry(curve,16,radius,6,false),surface);
  }
  function profile(parent,name,surface,points,position=[0,0,0],depth=.7) {
    const path=new THREE.SplineCurve(points.map(([x,y])=>new THREE.Vector2(x,y)));
    const geometry=new THREE.LatheGeometry(path.getPoints(28),24);
    const part=mesh(parent,name,geometry,surface,position);
    part.scale.z=depth;return part;
  }

  // Subtle waist and shoulders: a shaped shirt instead of a box or straight cylinder.
  profile(group,'rounded-torso',shirt,[[0,0],[.21,0],[.275,.025],[.28,.12],[.265,.32],[.295,.50],[.345,.67],[.33,.72],[.23,.76],[.13,.775],[0,.775]],[0,.94,0],.70);
  // Hem and collar follow the form and distinguish clothing from the body.
  oval(group,'neck',skin,[0,1.73,0],[.115,.16,.11]);
  const collar=mesh(group,'shirt-collar',new THREE.TorusGeometry(.137,.015,8,32),shirtDetail,[0,1.723,0]);collar.rotation.x=Math.PI/2;collar.scale.y=.82;
  const collarInner=mesh(group,'collar-inner',new THREE.TorusGeometry(.121,.006,6,32),shirt,[0,1.729,0]);collarInner.rotation.x=Math.PI/2;collarInner.scale.y=.82;

  // Soft oval head, with low-key, readable features rather than a realistic face.
  const firstHeadPart=group.children.length;
  oval(group,'head',skin,[0,2.035,0],[.265,.31,.235]);
  for(const side of [-1,1]) {
    oval(group,'ear',skin,[side*.258,2.015,-.005],[.047,.075,.041]);
    oval(group,'ear-inner',skinWarm,[side*.278,2.018,.026],[.014,.038,.012]);
    // The whites, iris and small highlight give the simple expression life.
    oval(group,'eye-white',eyeWhite,[side*.097,2.075,.211],[.061,.037,.016]);
    oval(group,'eye',iris,[side*.097,2.074,.226],[.030,.032,.012]);
    oval(group,'pupil',pupil,[side*.097,2.074,.236],[.017,.023,.007]);
    oval(group,'eye-highlight',catchlight,[side*.090,2.085,.243],[.006,.008,.004]).castShadow=false;
    line(group,'eyebrow',eyebrowMaterial,[[side*.050,2.126,.235],[side*.090,2.139,.231],[side*.145,2.126,.214]],.010);
  }
  oval(group,'nose',skin,[0,2.025,.235],[.036,.047,.030]);
  // A slight smile is visible without exaggerated cartoon features.
  line(group,'smile',eyebrowMaterial,[[-.064,1.957,.220],[-.033,1.947,.229],[0,1.944,.232],[.033,1.947,.229],[.064,1.957,.220]],.006);
  line(group,'lower-lip',skinWarm,[[-.03,1.932,.223],[0,1.929,.227],[.03,1.932,.223]],.004);

  // Single flowing hair shell, with a softer uneven fringe and longer back.
  // The cap is shaped around the head, so it doesn't read as separate black balls.
  const positions=[], indices=[];const around=48, down=18;
  for(let j=0;j<=down;j++) for(let i=0;i<=around;i++) {
    const phi=2*Math.PI*i/around, forward=Math.cos(phi);
    const hairline=1.70-.52*forward + .035*Math.sin(phi*5+.5)*Math.max(0,forward);
    const theta=hairline*j/down;
    positions.push(.284*Math.sin(theta)*Math.sin(phi), 2.045+.330*Math.cos(theta), -.015+.258*Math.sin(theta)*Math.cos(phi));
  }
  for(let j=0;j<down;j++) for(let i=0;i<around;i++){
    const a=j*(around+1)+i,b=a+around+1;
    // Winding points outwards.
    indices.push(a,b,a+1,b,b+1,a+1);
  }
  const hairGeometry=new THREE.BufferGeometry();hairGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));hairGeometry.setIndex(indices);hairGeometry.computeVertexNormals();
  mesh(group,'hair-cap',hairGeometry,hair);
  // Directional strand lines sit directly on the curved hair surface.
  // They are restrained enough to read as texture, not separate floating wires.
  function onHair(theta, phi) {
    return [.286*Math.sin(theta)*Math.sin(phi), 2.045+.332*Math.cos(theta), -.015+.260*Math.sin(theta)*Math.cos(phi)];
  }
  for(const angle of [-1.18,-.72,-.30,.24,.78,1.24,2.05,2.8,3.5,4.2]) {
    const strand=[];
    for(let i=0;i<=9;i++) {
      const theta=.22+i*.10, phi=angle+.20*(1-i/9);
      strand.push(onHair(theta,phi));
    }
    line(group,'hair-sweep',hairDetail,strand,.0025).castShadow=false;
  }
  // A gently swept, uneven fringe makes the hairline feel natural.
  for(const [x,y,z,sx,angle] of [[-.155,2.175,.188,.082,-.30],[-.075,2.19,.208,.095,-.20],[.015,2.195,.214,.088,-.16],[.10,2.187,.198,.078,-.10]]) {
    const lock=oval(group,'hair-fringe',hair,[x,y,z],[sx,.038,.033]);
    lock.rotation.z=angle;
  }

  // Scale the head as one assembly around the neck; this keeps the proportions
  // youthful and stylized while avoiding a toddler-like oversized head.
  const headParts=group.children.slice(firstHeadPart);
  const headGroup=new THREE.Group();headGroup.name='head-assembly';headGroup.position.y=1.73;
  for(const part of headParts){group.remove(part);part.position.y-=1.73;headGroup.add(part);}
  headGroup.scale.setScalar(.87);group.add(headGroup);

  function arm(side) {
    const pivot=new THREE.Group(); pivot.name=side<0?'left-arm':'right-arm';
    pivot.position.set(side*.33,1.59,0); pivot.rotation.z=side*.075; group.add(pivot);
    oval(pivot,'shoulder',shirt,[side*.035,.005,0],[.114,.105,.126]);
    profile(pivot,'sleeve',shirt,[[0,0],[.10,0],[.118,.018],[.12,.12],[.105,.25],[.07,.29],[0,.29]],[side*.055,-.22,0],.93);
    const cuff=mesh(pivot,'sleeve-edge',new THREE.TorusGeometry(.104,.008,8,32),shirtDetail,[side*.055,-.211,0]);cuff.rotation.x=Math.PI/2;cuff.scale.y=.93;
    profile(pivot,'forearm',skin,[[0,0],[.070,0],[.083,.035],[.095,.20],[.10,.34],[.08,.39],[0,.39]],[side*.055,-.59,0],.95);
    oval(pivot,'hand',skin,[side*.055,-.66,.01],[.090,.12,.085]);
    oval(pivot,'thumb',skin,[side*-.015,-.64,.038],[.038,.063,.045]);
    return pivot;
  }
  function leg(side) {
    const pivot=new THREE.Group(); pivot.name=side<0?'left-leg':'right-leg';
    pivot.position.set(side*.155,1.11,0); pivot.scale.y=1.13; group.add(pivot);
    profile(pivot,'trouser-leg',pants,[[0,0],[.10,0],[.12,.025],[.125,.12],[.13,.34],[.145,.59],[.14,.79],[.115,.88],[0,.88]],[0,-.87,0],.90);
    const cuff=mesh(pivot,'trouser-cuff',new THREE.TorusGeometry(.115,.006,8,32),pantsDetail,[0,-.835,0]);cuff.rotation.x=Math.PI/2;cuff.scale.y=.90;
    // Rounded, recognizably sneaker-like silhouette: heel, toe, sole and laces.
    const shoeSole=mesh(pivot,'shoe-sole',new RoundedBoxGeometry(.29,.075,.43,2,.035),sole,[0,-.93,.075]);
    const upper=mesh(pivot,'sneaker',new RoundedBoxGeometry(.275,.15,.395,3,.065),shoes,[0,-.855,.07]);
    oval(pivot,'shoe-toe',shoes,[0,-.866,.19],[.136,.069,.13]);
    for(const z of [-.005,.045,.095]) line(pivot,'shoelace',shoeDetail,[[-.065,-.775,z],[0,-.768,z+.008],[.065,-.775,z]],.005);
    return pivot;
  }
  const leftArm=arm(-1),rightArm=arm(1);
  const upperBody=new THREE.Group();upperBody.name='upper-body';upperBody.position.y=.99;
  for(const part of [...group.children]) {group.remove(part);part.position.y-=.87;upperBody.add(part);}
  group.add(upperBody);
  const leftLeg=leg(-1),rightLeg=leg(1);
  // Tiny details are too small to cast useful shadows, but cost shadow-map draws.
  const noShadow=new Set(['eye-white','eye','pupil','eye-highlight','eyebrow','nose','smile','lower-lip','ear-inner','hair-sweep','shirt-hem','shirt-collar','collar-inner','sleeve-edge','trouser-cuff','shoelace']);
  group.traverse(part=>{if(part.isMesh && noShadow.has(part.name)) part.castShadow=false;});
  return {group,upperBody,leftArm,rightArm,leftLeg,rightLeg};
}
