import * as THREE from 'three';
import './style.css';
import { createWalkCycle } from './walk-cycle.js';
import { cairoMinutes, lightingAt } from './daylight.js';
import { storefronts, plazaFeature, isNeighborhoodFeatureBlocked } from './neighborhood-layout.js';

const app = document.querySelector('#app');
app.innerHTML = `
<div id="world" aria-label="3D Zemary X neighborhood"></div>
<div class="hud">
  <div class="topbar"><div class="brand"><div class="brand-mark">ZX</div><div><div class="brand-title">ZEX WORLD</div><div class="brand-sub">YOUR WORLD, YOUR STORY</div></div></div>
  <div class="top-actions"><button id="camera-btn" class="glass-btn" title="Switch camera view"><span>◉</span> <span class="label">Change view</span></button><button id="phone-btn" class="glass-btn"><span>▯</span> <span class="label">Phone</span></button><button id="help-btn" class="icon-btn help-button" aria-label="Show controls">?</button></div></div>
  <div class="location"><div class="eyebrow">WELCOME TO ZEX WORLD</div><h1>Zemary X<br>Neighborhood<span style="color:#dce982">.</span></h1><p>A little place to call your own.</p></div>
  <aside class="side-card"><div class="card-label">YOUR NEIGHBORHOOD</div><h2>A place to begin</h2><p>Explore the streets, find your home, and take a drive.</p><div class="card-row"><span class="card-dot"></span><span id="area-label">Zemary X · Local</span></div></aside>
  <div id="crosshair" class="crosshair hidden"></div><div id="prompt" class="prompt hidden"></div><div id="toast" class="toast hidden" role="status"></div>
  <div class="bottom"><div class="hint-panel"><div class="hint-title">Make yourself at home</div><div class="hint-text"><span class="key">W A S D</span> Move &nbsp; <span class="key">Mouse</span> Look &nbsp; <span class="key">E</span> Interact &nbsp; <span class="key">V</span> View</div></div><div class="status"><span class="dot"></span><span id="status-text">EXPLORING ON FOOT</span></div></div>
  <div class="mobile-controls"><div id="joystick" class="joystick" aria-label="Movement joystick"><div id="stick" class="stick"></div></div><div class="touch-actions"><button id="touch-view" aria-label="Change camera view">VIEW</button><button id="touch-interact" class="interact hidden" aria-label="Enter car">ENTER</button></div></div>
</div>
<div id="welcome" class="welcome-wrap"><div class="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><div class="eyebrow">ZEMARY X NEIGHBORHOOD</div><h2 id="welcome-title">Welcome home.</h2><p>Explore your neighborhood, visit your home, or take the car for a drive.</p><div class="control-guide"><div class="guide-mobile"><strong>On your phone</strong><span>Rotate for the best view. Use the left joystick to move, and drag the world to look around. Tap ENTER near the car.</span></div><div class="guide-desktop"><strong>On a computer</strong><span>WASD to move · mouse to look · E to use the car · V to change view.</span></div><div><strong>With a controller</strong><span>Left stick to move · right stick to look · A / Cross to use the car · B / Circle to change view.</span></div></div><button id="start-btn" class="primary">LET'S EXPLORE &nbsp; →</button></div></div>
<div id="phone-wrap" class="phone-wrap hidden"><div class="phone" role="dialog" aria-label="ZEX phone"><div class="phone-head"><div>ZEX PHONE &nbsp; <span>● ONLINE</span></div><button id="close-phone" aria-label="Close phone">×</button></div><iframe id="phone-frame" title="ZEX System website" allow="fullscreen"></iframe><div class="phone-foot">LIVE FROM ZEX SYSTEM &nbsp;·&nbsp; <a href="https://zex-system.web.app/" target="_blank" rel="noopener noreferrer">OPEN IN NEW TAB ↗</a></div></div></div>`;

const $ = (s) => document.querySelector(s);
const world = $('#world');
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
catch { world.innerHTML = '<p style="padding:30px">Your browser could not start 3D graphics. Please enable WebGL or try another browser.</p>'; throw new Error('WebGL unavailable'); }
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
world.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color('#91c4e9');
scene.fog = new THREE.Fog('#91c4e9', 105, 230);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 300);
const hemi = new THREE.HemisphereLight('#f4f5dc', '#657d66', 2.05); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff5d5', 2.5); sun.position.set(-35, 60, 25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left:-85,right:85,top:85,bottom:-85,near:.5,far:160}); sun.shadow.bias = -.0004; scene.add(sun);
const mat = (color, options={}) => new THREE.MeshStandardMaterial({ color, roughness:.86, ...options });
const materials = { grass:mat('#91a782'), asphalt:mat('#62676a'), curb:mat('#bcbcb4'), sidewalk:mat('#d0cbc2'), cream:mat('#ebe4cd'), white:mat('#f4f1df'), roof:mat('#636f5a'), dark:mat('#354d40'), window:mat('#8ba6ad',{metalness:.15,roughness:.3,emissive:'#e9ae72',emissiveIntensity:0}), wood:mat('#a77954'), trim:mat('#8eaa75'), yellow:mat('#dfeb78'), car:mat('#dce779',{metalness:.25,roughness:.38}), tire:mat('#2e3733'), roadline:mat('#e9e9d1'), dirt:mat('#c0c19f') };
const unitBox = new THREE.BoxGeometry(1,1,1);
function box(parent,w,h,d,x,y,z,m,shadow=true){const mesh=new THREE.Mesh(unitBox,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cyl(parent,r1,r2,h,x,y,z,m,segments=12){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function sign(parent,text,x,y,z,width=8,height=2,background='#374e3b',color='#f1f4da'){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#d7e59a';ctx.lineWidth=7;ctx.strokeRect(9,9,1006,238);ctx.fillStyle=color;ctx.font='700 78px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,132,940);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
// Ground, main road, footpaths and street markings.
box(scene,220,.3,180,0,-.2,0,materials.grass,false);
box(scene,170,.12,14,0,.01,0,materials.asphalt,false);
// A paved district gives the prototype an urban base; garden plots add restrained greenery.
box(scene,170,.06,72,0,-.03,0,materials.curb,false);
box(scene,170,.16,4,0,.06,-9,materials.sidewalk,false);box(scene,170,.16,4,0,.06,9,materials.sidewalk,false);
box(scene,170,.12,.2,0,.1,-7.05,materials.curb,false);box(scene,170,.12,.2,0,.1,7.05,materials.curb,false);
for(let x=-80;x<82;x+=8)box(scene,4,.03,.15,x,.09,0,materials.roadline,false);
for(let x=-3;x<=3;x+=1.2)box(scene,.65,.03,3,x,.1,-5,materials.roadline,false);
// Add paths to houses.
function path(x,z){box(scene,3,.08,Math.abs(z)-10,x,.08,z/2+(z>0?5:-5),materials.sidewalk,false)}
// Landscaping.
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(g,.25*s,.35*s,3.1*s,0,1.55*s,0,materials.wood);for(const [dx,dy,dz,r] of [[0,4.2,0,1.6],[-.9,3.7,0,1.25],[.9,3.8,.15,1.3],[0,3.7,-.8,1.2]]){const a=new THREE.Mesh(new THREE.IcosahedronGeometry(r*s,1),mat('#668c60'));a.position.set(dx*s,dy*s,dz*s);a.castShadow=true;g.add(a)}}
for(const [x,z,s] of [[-80,-22,1],[-66,-37,1.2],[-54,13,.8],[-47,36,1],[-13,39,1.2],[12,38,.85],[43,28,.75],[78,14,.8],[78,-37,1],[37,-42,1.2],[2,-39,.9],[-32,-40,1]]) tree(x,z,s);
const lampMaterial = new THREE.MeshBasicMaterial({color:'#fff1d2'});
function streetLight(x,z){cyl(scene,.1,.14,6,x,3,z,materials.dark);box(scene,1.4,.12,.12,x+.55,5.95,z,materials.dark);box(scene,.55,.16,.4,x+1.1,5.85,z,lampMaterial,false);}
for(let x=-65;x<75;x+=25){streetLight(x,-10.2);streetLight(x+12,10.2)}
// A small number of non-shadow-casting lights keeps night streets warm without
// the cost of a shadow map for every lamp.
const streetGlow = [[-40,-10.2],[-15,-10.2],[22,10.2]].map(([x,z]) => {
 const light=new THREE.PointLight('#ffd8a6',0,22,2); light.position.set(x+1.1,5.5,z); scene.add(light); return light;
});
function shrub(x,z){const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.8,1),mat('#77966c'));mesh.position.set(x,.65,z);mesh.castShadow=true;scene.add(mesh)}
// Houses. The first house has an actual doorway and furnished interior.
const homeRoofs=[];
const gardenLeaf=mat('#77936c');
const gardenPlant = new THREE.IcosahedronGeometry(.32,1);
function house(x,z,opts={}){
 const {home=false,flip=false,wall='#e6dec9',roof='#6a7964'}=opts;const g=new THREE.Group();g.position.set(x,0,z);if(flip)g.rotation.y=Math.PI;scene.add(g);const wallMat=mat(wall),roofMat=mat(roof);const w=13,d=10,h=5;
 box(g,w,.3,d,0,.15,0,materials.cream);box(g,w,h,.35,0,2.7,d/2,wallMat);box(g,.35,h,d,-w/2,2.7,0,wallMat);box(g,.35,h,d,w/2,2.7,0,wallMat);
 if(home){box(g,4.8,h,.35,-4.1,2.7,-d/2,wallMat);box(g,4.8,h,.35,4.1,2.7,-d/2,wallMat);box(g,3.4,1.6,.35,0,4.4,-d/2,wallMat);box(g,3.1,.09,1.2,0,.24,-5.15,materials.wood);}
 else {box(g,w,h,.35,0,2.7,-d/2,wallMat);box(g,2.1,3,.1,0,1.8,-5.22,materials.wood);}
 for(const wx of [-4.2,4.2]){box(g,2.25,2,.12,wx,3,-5.22,materials.white);box(g,1.95,1.7,.14,wx,3,-5.31,materials.window);box(g,.09,1.7,.16,wx,3,-5.4,materials.white);box(g,1.95,.09,.16,wx,3,-5.4,materials.white)}
 // Repeated low-rise forms with layered modern details, not team colors.
 const roofMesh=box(g,14.1,.38,11.2,0,5.4,0,roofMat);home&&homeRoofs.push(roofMesh);
 const cap=box(g,13.4,.25,10.6,0,5.7,0,materials.cream);home&&homeRoofs.push(cap);
 // Set-back upper storey, deep window frames and a simple balcony give the
 // houses a common architectural language without repeating team colours.
 function upperBox(w,h,d,x,y,z,material) {
   const part=box(g,w,h,d,x,y,z,material); if(home) homeRoofs.push(part); return part;
 }
 upperBox(10.8,3.25,7.5,0,7.4,.85,wallMat);
 upperBox(11.5,.3,8.2,0,9.15,.85,materials.cream);
 upperBox(4.7,.18,1.45,-2.5,5.95,-3.55,materials.cream);
 upperBox(4.6,.12,.15,-2.5,7.05,-4.25,roofMat);
 for (const xx of [-4.55,-3.5,-2.5,-1.5,-.45]) upperBox(.1,1.1,.1,xx,6.5,-4.25,roofMat);
 for (const xx of [-2.5,2.5]) {
   upperBox(2.55,2,.16,xx,7.5,-2.94,materials.white);
   upperBox(2.25,1.72,.18,xx,7.5,-3.04,materials.window);
   upperBox(.1,1.72,.2,xx,7.5,-3.15,materials.white);
 }
 for (const sx of [-1,1]) {
   box(g,.32,4.7,.32,sx*6.1,2.65,-5.2,materials.cream);
   box(g,2.7,.18,.55,sx*4.2,1.9,-5.38,materials.wood);
   // Each house has two small garden beds, leaving the central entrance open.
   box(g,4.5,.12,2.2,sx*4.3,.1,-7.5,materials.grass,false);
   box(g,3.2,.34,.45,sx*4.3,.3,-8.35,materials.cream);
   for (const dx of [-.95,0,.95]) {
     const plant = new THREE.Mesh(gardenPlant, gardenLeaf);
     plant.position.set(sx*4.3+dx,.62,-8.35);
     plant.scale.setScalar(.8+((Math.abs(x)+Math.abs(z)+Math.round(dx*10)+20)%4)*.12); g.add(plant);
   }
 }
 box(g,3.8,.26,1.45,0,3.65,-5.75,materials.cream);
 box(g,3.4,.11,.14,0,3.48,-6.38,roofMat);
 // Timber accent fins add texture and depth without image-heavy assets.
 for (const xx of [-.9,-.6,-.3,0,.3,.6,.9]) box(g,.08,1.15,.09,xx,4.45,-5.24,materials.wood);
 box(g,15,.12,1.1,0,.12,-5.9,materials.sidewalk,false);
 if(home){
   box(g,4,.22,2.5,0,.34,-1,mat('#b8ba8b')); // rug
   box(g,3,.6,1.3,-3.7,.65,2.7,mat('#a2ad8b'));box(g,3,1, .4,-3.7,1.2,3.2,mat('#a2ad8b'));
   box(g,1.5,.5,1,0,.65,1.2,materials.wood);box(g,2.5,1.2,1.2,4.3,.9,3.4,materials.wood);box(g,2,.6,.15,0,3.2,4.77,materials.dark);
   // Interior remains intentionally simple for this visual prototype.
 }
 path(x,z);return g;
}
house(-28,23,{home:true});house(0,23,{wall:'#e6d1b7',roof:'#988979'});house(29,23,{wall:'#dfdfcb',roof:'#7e8d78'});house(-31,-25,{flip:true,wall:'#e8dcc7',roof:'#7f8976'});house(1,-25,{flip:true,wall:'#d6ddd0',roof:'#6e8072'});
// A few freestanding planters soften the more urban streetscape.
for(const [x,z] of [[-46,11.8],[-14,-11.8],[16,11.8],[43,-11.8]]) {
 box(scene,2.2,.55,1.1,x,.28,z,materials.cream); shrub(x,z);
}
// Neighborhood center: a compact, walkable public square, with closed shop
// fronts as scenery. Shop functions and access are intentionally for later.
const plazaStone=mat('#ded5c5');
const plazaAccent=mat('#a99988');
const plazaDark=mat('#535b5a');
box(scene,44,.13,30,60,.07,24,plazaStone,false);
box(scene,44,.06,.3,60,.16,9.2,plazaAccent,false);
// Thin seams read as paving from a distance; shared instancing limits draw calls.
const pavingSeams = new THREE.InstancedMesh(unitBox, plazaAccent, 19);
const seamTransform = new THREE.Object3D();
for (let i=0;i<19;i++) {
 seamTransform.position.set(40+i*2.2,.145,23); seamTransform.scale.set(.025,.012,28);
 seamTransform.updateMatrix(); pavingSeams.setMatrixAt(i,seamTransform.matrix);
}
pavingSeams.receiveShadow=true; scene.add(pavingSeams);
for (const shop of storefronts) {
 const g=new THREE.Group(); g.position.set(shop.x,0,shop.z); scene.add(g);
 const walls=mat(shop.wall), awning=mat(shop.accent);
 box(g,12,8.5,9,0,4.25,0,walls);
 box(g,12.5,.35,9.6,0,8.7,0,materials.cream);
 box(g,12.2,.25,.65,0,4.65,-4.6,materials.cream);
 // Tall glazing is inset between pilasters; the door is a closed visual shell.
 box(g,10.6,3.6,.12,0,2.55,-4.56,materials.dark);
 for (const xx of [-3.6,0,3.6]) {
   box(g,3.25,3.15,.15,xx,2.6,-4.65,materials.window);
   box(g,.1,3.15,.18,xx,2.6,-4.76,materials.white);
 }
 for (const xx of [-5.6,5.6]) box(g,.55,8.5,.55,xx,4.25,-4.55,materials.cream);
 box(g,10.4,.22,1.35,0,4.22,-5.15,awning);
 for (const xx of [-3.6,0,3.6]) {
   box(g,2.8,2.1,.14,xx,6.55,-4.57,materials.white);
   box(g,2.5,1.8,.16,xx,6.55,-4.66,materials.window);
   box(g,.08,1.8,.18,xx,6.55,-4.76,materials.white);
 }
 sign(g,shop.label,0,4.97,-4.94,4.8,.65,'#4d5653','#f7f0df');
}
// A modest tiered fountain and seating give the center an identifiable place.
cyl(scene,plazaFeature.radius,plazaFeature.radius,.45,60,.25,23,plazaAccent,24);
cyl(scene,2.35,2.35,.1,60,.53,23,materials.window,24);
cyl(scene,.42,.65,1.25,60,1.1,23,materials.cream,12);
cyl(scene,1.1,.8,.16,60,1.75,23,materials.cream,16);
for (const [x,z] of [[45,18],[75,19],[48,29],[72,29]]) {
 box(scene,2.6,.55,1.3,x,.34,z,materials.cream);
 box(scene,2.3,.12,1.05,x,.67,z,materials.grass,false);
 const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.7,1),gardenLeaf); bush.position.set(x,1.05,z); scene.add(bush);
}
// More clearly marked pedestrian crossings and low-key urban street furniture.
for (const crossing of [-51,40]) for(let z=-6;z<=6;z+=1.5) box(scene,3,.025,.7,crossing,.095,z,materials.roadline,false);
for (const x of [-58,-34,-10,14,38,62]) {
 for (const z of [-7.6,7.6]) box(scene,.12,.04,3.7,x,.15,z*1.18,materials.curb,false);
}
// A skyline beyond the playable test area suggests the scale of a future city.
// It is intentionally scenery rather than accessible new neighborhoods.
const backdropMaterials=[mat('#c6bdb0'),mat('#d9d2c5'),mat('#b9bdb9')];
const skylineBodies=[[],[],[]], skylineRoofs=[], skylineWindows=[];
for (const side of [-1,1]) for(let i=0;i<9;i++) {
 const x=-105+i*25, z=side*76, height=13+(i%3)*5;
 skylineBodies[i%3].push([x,height/2,z,18,height,14]);
 skylineRoofs.push([x,height+.15,z,18.5,.4,14.5]);
 for(let floor=0;floor<Math.floor((height-2)/4);floor++) for(const wx of [-5,0,5])
   skylineWindows.push([x+wx,3+floor*4,z-side*7.06,2.8,2,.08]);
}
function addInstances(material, transforms) {
 const mesh=new THREE.InstancedMesh(unitBox, material, transforms.length);
 const transform=new THREE.Object3D();
 transforms.forEach(([x,y,z,w,h,d],i)=>{
   transform.position.set(x,y,z); transform.scale.set(w,h,d); transform.updateMatrix();
   mesh.setMatrixAt(i,transform.matrix);
 });
 mesh.receiveShadow=true; scene.add(mesh);
}
skylineBodies.forEach((instances,i)=>addInstances(backdropMaterials[i],instances));
addInstances(materials.cream,skylineRoofs); addInstances(materials.window,skylineWindows);
// The reserved stadium site, deliberately left unbuilt.
box(scene,36,.08,25,53,.03,-29,mat('#b6c49b'),false);box(scene,36,.05,.16,53,.11,-16.5,materials.cream,false);box(scene,36,.05,.16,53,.11,-41.5,materials.cream,false);
for(let x=36;x<=70;x+=4){cyl(scene,.07,.07,1.2,x,.6,-16.5,materials.wood,8)}
sign(scene,'FUTURE STADIUM',53,3,-16.35,10,1.8,'#425a42');box(scene,.2,2,.2,49,1,-16.5,materials.wood);box(scene,.2,2,.2,57,1,-16.5,materials.wood);
// Decorative park / road furniture.
function bench(x,z){box(scene,3,.2,.7,x,.85,z,materials.wood);box(scene,3,.75,.15,x,1.3,z+.28,materials.wood);for(const dx of [-1.1,1.1])box(scene,.15,.8,.15,x+dx,.45,z,materials.dark)}bench(-11,12);bench(18,-12);bench(51,22);bench(69,22);
// Visitor avatar, deliberately simple and readable from a distance.
const avatar=new THREE.Group();scene.add(avatar);const clothes=mat('#334d3e'), skin=mat('#d2a17b'), trousers=mat('#313b39');
box(avatar,.75,1.05,.4,0,1.35,0,clothes);cyl(avatar,.29,.29,.55,0,2.13,0,skin);
function limb(x, y, width, material) {const pivot=new THREE.Group();pivot.position.set(x,y,0);avatar.add(pivot);box(pivot,width,.8,.28,0,-.4,0,material);return pivot;}
const leftLeg=limb(-.2,.83,.27,trousers),rightLeg=limb(.2,.83,.27,trousers);
const leftArm=limb(-.49,1.7,.22,clothes),rightArm=limb(.49,1.7,.22,clothes);
const walkCycle=createWalkCycle();
const car=new THREE.Group();scene.add(car);box(car,2.8,.65,5,0,.9,0,materials.car);box(car,2.5,.85,2.6,0,1.62,-.15,materials.car);box(car,2.15,.6,.08,0,1.65,1.19,materials.window);box(car,2.15,.6,.08,0,1.65,-1.49,materials.window);for(const s of [-1,1]){box(car,.08,.6,2.2,s*1.27,1.65,-.15,materials.window);for(const z of [-1.55,1.55]){const wheel=cyl(car,.48,.48,.3,s*1.4,.52,z,materials.tire,16);wheel.rotation.z=Math.PI/2;}}box(car,2,.2,.08,0,.98,2.53,materials.cream);box(car,2,.16,.08,0,.98,-2.53,mat('#bd6e5e'));
// Collision boundaries keep the four decorative houses closed, while the front doorway of your home remains open.
function blocked(x, z, carMode = false) {
 const pad = carMode ? 1.4 : .3;
 if (isNeighborhoodFeatureBlocked(x,z,pad)) return true;
 for (const [hx, hz] of [[0,23],[29,23],[-31,-25],[1,-25]]) {
  if (Math.abs(x-hx) < 6.5+pad && Math.abs(z-hz) < 5+pad) return true;
 }
 const dx=x+28, dz=z-23;
 if (carMode) return Math.abs(dx)<6.5+pad && Math.abs(dz)<5+pad;
 if (Math.abs(dx)<6.5+pad && Math.abs(dz)<5+pad) {
  const side = Math.abs(dx)>6.5-pad;
  const back = dz>5-pad;
  const front = dz < -5+pad && Math.abs(dx)>1.35;
  return side || back || front;
 }
 return false;
}
const state={position:new THREE.Vector3(-19,0,13),carPos:new THREE.Vector3(8,0,3),carAngle:Math.PI/2,speed:0,yaw:Math.PI,pitch:-.12,third:true,driving:false,phone:false,welcoming:true};
car.position.copy(state.carPos);avatar.position.copy(state.position);
const keys={};let joy={x:0,y:0};let lastTime=performance.now(), toastTimer;const gamepadPrev={};
function notify(text){const t=$('#toast');t.textContent=text;t.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),2400)}
function toggleCamera(){state.third=!state.third;notify(state.third?'Third-person view':'First-person view')}
function openPhone(){state.phone=true;document.exitPointerLock?.();$('#phone-wrap').classList.remove('hidden');if(!$('#phone-frame').src)$('#phone-frame').src='https://zex-system.web.app/';}
function closePhone(){state.phone=false;$('#phone-wrap').classList.add('hidden')}
function interact(){if(state.phone||state.welcoming)return;if(state.driving){state.driving=false;state.speed=0;state.position.copy(state.carPos).add(new THREE.Vector3(Math.cos(state.carAngle)*2.4,0,-Math.sin(state.carAngle)*2.4));notify('You left the car');}else if(state.position.distanceTo(state.carPos)<5){state.driving=true;state.carAngle=car.rotation.y;state.yaw=state.carAngle+Math.PI;notify('You are driving');}else notify('Walk closer to the car to enter');}
$('#camera-btn').onclick=toggleCamera;$('#touch-view').onclick=toggleCamera;$('#phone-btn').onclick=openPhone;$('#close-phone').onclick=closePhone;$('#touch-interact').onclick=interact;
$('#help-btn').onclick=()=>{state.welcoming=true;document.exitPointerLock?.();$('#welcome').classList.remove('hidden')};
$('#start-btn').onclick=()=>{state.welcoming=false;$('#welcome').classList.add('hidden');notify(matchMedia('(pointer: coarse)').matches?'Drag the world to look around':'Click the world to look around');};
window.addEventListener('keydown',e=>{if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&!state.phone)e.preventDefault();if(!e.repeat){if(e.code==='Escape'&&state.phone){closePhone();return}if(state.welcoming||state.phone)return;if(e.code==='KeyE')interact();if(e.code==='KeyV')toggleCamera();if(e.code==='KeyP')openPhone();}keys[e.code]=true});window.addEventListener('keyup',e=>keys[e.code]=false);window.addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=false);joy={x:0,y:0}});
renderer.domElement.addEventListener('click',()=>{if(!state.phone&&!state.welcoming&&matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.()});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!state.phone){state.yaw-=e.movementX*.0025;state.pitch=THREE.MathUtils.clamp(state.pitch-e.movementY*.002,-.8,.65)}});
let lookTouch=null;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&!state.phone&&!state.welcoming){lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)}});renderer.domElement.addEventListener('pointermove',e=>{if(lookTouch&&lookTouch.id===e.pointerId){state.yaw-=(e.clientX-lookTouch.x)*.005;state.pitch=THREE.MathUtils.clamp(state.pitch-(e.clientY-lookTouch.y)*.004,-.8,.65);lookTouch.x=e.clientX;lookTouch.y=e.clientY}});renderer.domElement.addEventListener('pointerup',()=>lookTouch=null);renderer.domElement.addEventListener('pointercancel',()=>lookTouch=null);
const joystick=$('#joystick'),stick=$('#stick');let joyId=null;function moveJoy(e){const r=joystick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),len=Math.max(1,Math.hypot(x,y));joy={x:x/len,y:y/len};stick.style.transform=`translate(${joy.x*30}px, ${joy.y*30}px)`}joystick.addEventListener('pointerdown',e=>{joyId=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoy(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e)});function resetJoy(){joyId=null;joy={x:0,y:0};stick.style.transform=''}joystick.addEventListener('pointerup',resetJoy);joystick.addEventListener('pointercancel',resetJoy);
function gamepadInput(dt){const gp=navigator.getGamepads?.()[0];if(!gp)return {x:0,y:0};const dead=v=>Math.abs(v)>.18?v:0;state.yaw-=dead(gp.axes[2]||0)*2*dt;state.pitch=THREE.MathUtils.clamp(state.pitch-dead(gp.axes[3]||0)*1.4*dt,-.8,.65);for(const [i,fn] of [[0,interact],[1,toggleCamera],[3,()=>state.phone?closePhone():openPhone()]]){const pressed=gp.buttons[i]?.pressed;if(pressed&&!gamepadPrev[i])fn();gamepadPrev[i]=pressed}return{x:dead(gp.axes[0]||0),y:dead(gp.axes[1]||0)}}
function update(dt){
 const gp=gamepadInput(dt);let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x+gp.x;let y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+joy.y+gp.y;if(state.phone||state.welcoming){x=0;y=0}
 const previousX=state.position.x, previousZ=state.position.z;
 if(state.driving){const accel=-y;state.speed=THREE.MathUtils.damp(state.speed,accel*11,accel?1.8:3,dt);state.carAngle-=x*dt*1.25*Math.min(1,Math.abs(state.speed)/2)*Math.sign(state.speed||1);const nextX=state.carPos.x+Math.sin(state.carAngle)*state.speed*dt, nextZ=state.carPos.z+Math.cos(state.carAngle)*state.speed*dt;if(!blocked(nextX,nextZ,true)){state.carPos.x=nextX;state.carPos.z=nextZ}else state.speed=0;state.carPos.x=THREE.MathUtils.clamp(state.carPos.x,-80,80);state.carPos.z=THREE.MathUtils.clamp(state.carPos.z,-48,48);car.position.copy(state.carPos);car.rotation.y=state.carAngle;avatar.visible=false;}
 else {const len=Math.hypot(x,y);if(len>.05){x/=Math.max(1,len);y/=Math.max(1,len);const sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);const nextX=state.position.x+(cos*x+sin*y)*5*dt, nextZ=state.position.z+(-sin*x+cos*y)*5*dt;if(!blocked(nextX,state.position.z))state.position.x=nextX;if(!blocked(state.position.x,nextZ))state.position.z=nextZ;state.position.x=THREE.MathUtils.clamp(state.position.x,-80,80);state.position.z=THREE.MathUtils.clamp(state.position.z,-48,48);avatar.rotation.y=Math.atan2(cos*x+sin*y,-sin*x+cos*y)}avatar.position.copy(state.position);avatar.visible=state.third;}
 const distance=state.driving?0:Math.hypot(state.position.x-previousX,state.position.z-previousZ);
 const gait=walkCycle(distance,dt);leftLeg.rotation.x=gait.swing;rightLeg.rotation.x=-gait.swing;leftArm.rotation.x=-gait.swing*.75;rightArm.rotation.x=gait.swing*.75;
 if(!state.driving)avatar.position.y=state.position.y+gait.bob;
 const inside=!state.driving&&Math.abs(state.position.x+28)<6.3&&state.position.z>18.1&&state.position.z<28;homeRoofs.forEach(m=>m.visible=!inside);
 const target=(state.driving?state.carPos:state.position).clone().add(new THREE.Vector3(0,state.driving?1.5:1.65,0));const yaw=state.yaw;const pitch=state.pitch;const dir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 const desired=target.clone();if(state.third){desired.addScaledVector(dir,inside?-3.2:state.driving?-10:-7);desired.y+=inside?.6:state.driving?2.8:2;desired.y=Math.max(1.5,desired.y)}else if(state.driving){desired.y+=.25;desired.addScaledVector(dir,.25)}
 camera.position.lerp(desired,1-Math.exp(-8*dt));camera.lookAt(target.clone().addScaledVector(dir,inside?8:14));
 const nearCar=state.position.distanceTo(state.carPos)<5;const touchButton=$('#touch-interact');touchButton.classList.toggle('hidden',!state.driving&&!nearCar);touchButton.textContent=state.driving?'EXIT':'ENTER';touchButton.setAttribute('aria-label',state.driving?'Exit car':'Enter car');const prompt=$('#prompt');if(!state.phone&&!state.welcoming&&(state.driving||nearCar)){prompt.textContent=state.driving?'E / A · EXIT CAR':'E / A · ENTER CAR';prompt.classList.remove('hidden')}else prompt.classList.add('hidden');
 $('#status-text').textContent=state.driving?'OUT FOR A DRIVE':inside?'AT HOME':'EXPLORING ON FOOT';$('#area-label').textContent=inside?'Your home · Zemary X':state.position.x>38&&state.position.z>10?'Neighborhood center · Zemary X':'Zemary X · Local';$('#crosshair').classList.toggle('hidden',state.third||state.phone||state.welcoming);
}
const blendColor = (target, a, b, t) => target.set(a).lerp(new THREE.Color(b), t);
let nextLightingUpdate = 0;
function updateLighting(now) {
 if (now < nextLightingUpdate) return;
 nextLightingUpdate = now + 1000;
 const {a,b,t,minute} = lightingAt(cairoMinutes());
 const mix = key => THREE.MathUtils.lerp(a[key],b[key],t);
 blendColor(scene.background,a.sky,b.sky,t); scene.fog.color.copy(scene.background);
 blendColor(sun.color,a.sun,b.sun,t); blendColor(hemi.color,a.hemi,b.hemi,t);
 blendColor(hemi.groundColor,a.ground,b.ground,t);
 sun.intensity=mix('sunPower'); hemi.intensity=mix('hemiPower');
 const angle=(minute-360)/720*Math.PI;
 sun.position.set(-Math.cos(angle)*55, 12 + mix('elevation')*60, 28);
 materials.window.emissiveIntensity=mix('night')*.38;
 streetGlow.forEach(light => { light.intensity = mix('night') * 38; });
 lampMaterial.color.set('#fff1d2').multiplyScalar(.65+mix('night')*.35);
}
function frame(now){updateLighting(now);const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;update(dt);renderer.render(scene,camera);requestAnimationFrame(frame)}requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)});
