import * as THREE from 'three';
import './style.css';
import { createWalkCycle, groundedWalkOffset } from './walk-cycle.js';
import { createWorldClock, lightingAt, parseClockInput, clockInputValue, formatClock, celestialAt } from './daylight.js';
import { createFixtureLighting } from './light-sources.js';
import { createLightEffects } from './light-effects.js';
import { bounds, houses, home, storefronts, plazaFeature, isBlocked as isLayoutBlocked, isInsideHome } from './neighborhood-layout.js';
import { createObstacleRegistry, carContains, carFootprint, findCarExit } from './collision.js';
import { createReadableSign } from './sign.js';
import { createVisitor } from './visitor.js';
import { createNameLabel, validateVisitorName } from './visitor-name.js';

const app = document.querySelector('#app');
app.innerHTML = `
<div id="world" aria-label="3D Zemary X neighborhood"></div>
<div class="hud">
  <div class="topbar"><div class="brand"><div class="brand-mark">ZX</div><div><div class="brand-title">ZEX WORLD</div><div class="brand-sub">YOUR WORLD, YOUR STORY</div></div></div>
  <div class="top-actions"><button id="clock-btn" class="glass-btn clock-button" aria-expanded="false" aria-controls="clock-panel" aria-label="Open world clock"><span aria-hidden="true">◷</span><span id="clock-display">--:--</span></button><button id="camera-btn" class="glass-btn" title="Switch camera view"><span>◉</span> <span class="label">Change view</span></button><button id="phone-btn" class="glass-btn"><span>▯</span> <span class="label">Phone</span></button><button id="help-btn" class="icon-btn help-button" aria-label="Show controls">?</button></div></div>
  <div class="location"><div class="eyebrow">WELCOME TO ZEX WORLD</div><h1>Zemary X<br>Neighborhood<span style="color:#dce982">.</span></h1><p>A little place to call your own.</p></div>
  <aside class="side-card"><div class="card-label">YOUR NEIGHBORHOOD</div><h2>A place to begin</h2><p>Explore the streets, find your home, and take a drive.</p><div class="card-row"><span class="card-dot"></span><span id="area-label">Zemary X · Local</span></div></aside>
  <section id="clock-panel" class="clock-panel hidden" aria-labelledby="clock-title">
    <div class="clock-header"><div><div class="clock-eyebrow">WORLD CLOCK</div><h2 id="clock-title">Time of day</h2></div><button id="clock-close" class="clock-close" aria-label="Close world clock">×</button></div>
    <div class="clock-current"><span id="clock-large">--:--</span><span id="clock-mode" class="clock-mode">CAIRO LIVE</span></div>
    <p id="clock-description">Following Cairo time. Sunrise 6:00 AM · Sunset 6:00 PM.</p>
    <label class="clock-label" for="clock-slider">Preview a time</label>
    <input id="clock-slider" type="range" min="0" max="1439" step="1" value="720" aria-label="Preview time of day">
    <div class="clock-scale" aria-hidden="true"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>
    <div class="clock-presets"><button data-clock-time="360">Sunrise</button><button data-clock-time="720">Noon</button><button data-clock-time="1080">Sunset</button><button data-clock-time="1320">Night</button></div>
    <div class="clock-input-row"><label for="clock-input">Set exact time</label><input id="clock-input" type="time" step="60" aria-label="Set exact preview time"></div>
    <p class="clock-note">Preview runs at normal speed and resets when you reload.</p>
    <button id="clock-live" class="clock-live">Return to Cairo time</button>
  </section>
  <div id="crosshair" class="crosshair hidden"></div><div id="prompt" class="prompt hidden"></div><div id="toast" class="toast hidden" role="status"></div>
  <div class="bottom"><div class="hint-panel"><div class="hint-title">Make yourself at home</div><div class="hint-text"><span class="key">W A S D</span> Move &nbsp; <span class="key">Mouse</span> Look &nbsp; <span class="key">E</span> Interact &nbsp; <span class="key">V</span> View</div></div><div class="status"><span class="dot"></span><span id="status-text">EXPLORING ON FOOT</span></div></div>
  <div class="mobile-controls"><div id="joystick" class="joystick" aria-label="Movement joystick"><div id="stick" class="stick"></div></div><div class="touch-actions"><button id="touch-view" aria-label="Change camera view">VIEW</button><button id="touch-interact" class="interact hidden" aria-label="Enter car">ENTER</button></div></div>
</div>
<div id="welcome" class="welcome-wrap"><div class="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title"><div class="eyebrow">ZEMARY X NEIGHBORHOOD</div><h2 id="welcome-title">Welcome home.</h2><p>Explore your neighborhood, visit your home, or take the car for a drive.</p><form id="visitor-form"><label class="visitor-name-label" for="visitor-name-input">Your visitor name</label><input id="visitor-name-input" name="visitor-name" type="text" maxlength="48" autocomplete="nickname" placeholder="Enter a display name" aria-describedby="visitor-name-hint" required><p id="visitor-name-hint" class="visitor-name-hint">Temporary for this visit · up to 24 characters</p><div class="control-guide"><div class="guide-mobile"><strong>On your phone</strong><span>Rotate for the best view. Use the left joystick to move, and drag the world to look around. Tap ENTER near the car.</span></div><div class="guide-desktop"><strong>On a computer</strong><span>WASD to move · mouse to look · E to use the car · V to change view.</span></div><div><strong>With a controller</strong><span>Left stick to move · right stick to look · A / Cross to use the car · B / Circle to change view.</span></div></div><button id="start-btn" class="primary" type="submit">LET'S EXPLORE &nbsp; →</button></form></div></div>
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
scene.fog = new THREE.Fog('#91c4e9', 145, 300);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .1, 400);
const hemi = new THREE.HemisphereLight('#f4f5dc', '#657d66', 2.05); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff5d5', 2.5); sun.position.set(-35, 60, 25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, {left:-60,right:60,top:60,bottom:-60,near:.5,far:160}); sun.shadow.bias = -.0004; scene.add(sun, sun.target);
const mat = (color, options={}) => new THREE.MeshStandardMaterial({ color, roughness:.86, ...options });
// Tiny reusable procedural textures give surfaces detail without large downloads.
function grainTexture(seed, contrast, repeatX, repeatY) {
 const canvas=document.createElement('canvas'); canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d'), image=ctx.createImageData(128,128);
 let random=seed;
 for(let i=0;i<image.data.length;i+=4){
   random=(Math.imul(random,1664525)+1013904223)>>>0;
   const shade=255-((random>>>24)*contrast/255|0);
   image.data[i]=shade;image.data[i+1]=shade;image.data[i+2]=shade;image.data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);
 texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4); return texture;
}
const plasterTexture=grainTexture(11,22,2,2), pavementTexture=grainTexture(29,20,18,3), asphaltTexture=grainTexture(43,36,28,3);
const materials = { grass:mat('#91a782'), asphalt:mat('#62676a',{map:asphaltTexture}), curb:mat('#bcbcb4'), sidewalk:mat('#d0cbc2',{map:pavementTexture}), cream:mat('#ebe4cd'), white:mat('#f4f1df'), roof:mat('#636f5a'), dark:mat('#354d40'), window:mat('#8ba6ad',{metalness:.15,roughness:.3,emissive:'#e9ae72',emissiveIntensity:0}), wood:mat('#a77954'), trim:mat('#8eaa75'), yellow:mat('#dfeb78'), car:mat('#dce779',{metalness:.25,roughness:.38}), tire:mat('#2e3733'), roadline:mat('#e9e9d1'), dirt:mat('#c0c19f') };
const obstacles=createObstacleRegistry(), cameraObstacles=[];
const unitBox = new THREE.BoxGeometry(1,1,1);
function box(parent,w,h,d,x,y,z,m,shadow=true){const mesh=new THREE.Mesh(unitBox,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cyl(parent,r1,r2,h,x,y,z,m,segments=12){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;}
function cameraSolid(mesh){cameraObstacles.push(mesh);return mesh;}
function sign(parent,text,x,y,z,width=8,height=2,background='#374e3b',color='#f1f4da'){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle='#d7e59a';ctx.lineWidth=7;ctx.strokeRect(9,9,1006,238);ctx.fillStyle=color;ctx.font='700 78px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,132,940);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const panel=createReadableSign(tex,width,height);panel.position.set(x,y,z);parent.add(panel);return panel;
}
// Ground, main road, footpaths and street markings.
box(scene,320,.3,210,0,-.2,0,materials.grass,false);
box(scene,260,.12,14,0,.01,0,materials.asphalt,false);
// A paved district gives the prototype an urban base; garden plots add restrained greenery.
box(scene,260,.06,100,0,-.03,0,materials.curb,false);
box(scene,260,.16,4,0,.06,-9,materials.sidewalk,false);box(scene,260,.16,4,0,.06,9,materials.sidewalk,false);
box(scene,260,.12,.2,0,.1,-7.05,materials.curb,false);box(scene,260,.12,.2,0,.1,7.05,materials.curb,false);
for(let x=-124;x<126;x+=8)box(scene,4,.03,.15,x,.09,0,materials.roadline,false);
for(let x=-3;x<=3;x+=1.2)box(scene,.65,.03,3,x,.1,-5,materials.roadline,false);
// Add paths to houses.
function path(x,z){box(scene,3,.08,Math.abs(z)-10,x,.08,z/2+(z>0?5:-5),materials.sidewalk,false)}
// Landscaping.
// Shared smooth, softly varied foliage keeps the trees stylized without
// creating a unique material or high-polygon mesh for every leaf.
const foliageGeometry=new THREE.SphereGeometry(1,12,8);
const foliageMaterials=[mat('#658661'),mat('#77976c'),mat('#89a67a')];
function tree(x,z,s=1){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 cameraSolid(cyl(g,.22*s,.34*s,3.2*s,0,1.6*s,0,materials.wood));
 obstacles.addCircle(x,z,.34*s);
 const crowns=[[0,4.25,0,1.5,1.15,1.35],[-1,3.8,.1,1.2,.95,1.08],[.95,3.85,.15,1.15,1,1.1],[0,3.75,-.8,1.1,.9,1.1],[.25,4.9,.1,1.12,.92,1.06]];
 crowns.forEach(([dx,dy,dz,sx,sy,sz],i)=>{
   const leaf=new THREE.Mesh(foliageGeometry,foliageMaterials[(i+Math.abs(Math.round(x)))%foliageMaterials.length]);
   leaf.position.set(dx*s,dy*s,dz*s);leaf.scale.set(sx*s,sy*s,sz*s);leaf.castShadow=true;g.add(leaf);cameraSolid(leaf);
 });
}
for(const [x,z,s] of [[-112,-25,1],[-89,-48,1.2],[-73,13,.8],[-64,45,1],[-16,47,1.2],[20,47,.85],[68,33,.75],[109,14,.8],[110,-48,1],[56,-50,1.2],[8,-49,.9],[-52,-48,1]]) tree(x,z,s);
// Register visible fixtures as the source of each pool of nighttime light.
const fixtureMaterial = mat('#f4e5cb',{emissive:'#ffc579',emissiveIntensity:0,roughness:.6});
const lightSources = [];
function streetLight(x,z){
 cameraSolid(cyl(scene,.1,.14,6,x,3,z,materials.dark));
 obstacles.addCircle(x,z,.14);
 box(scene,1.4,.12,.12,x+.55,5.95,z,materials.dark);
 box(scene,.55,.16,.4,x+1.1,5.85,z,fixtureMaterial,false);
 lightSources.push({x:x+1.1,y:5.6,z,intensity:46,range:23,poolY:.19,poolSize:13,haloSize:1.7});
}
for(let x=-115;x<116;x+=25){streetLight(x,-10.2);streetLight(x+12,10.2)}
function shrub(x,z){const mesh=new THREE.Mesh(foliageGeometry,foliageMaterials[1]);mesh.position.set(x,.8,z);mesh.scale.set(.8,.65,.68);mesh.castShadow=true;scene.add(mesh);cameraSolid(mesh)}
// Houses. The first house has an actual doorway and furnished interior.
const homeRoofs=[];
const gardenLeaf=mat('#77936c');
const gardenPlant = new THREE.SphereGeometry(.32,10,7);
const glassHighlight = new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.22,depthWrite:false});
const stoneDetail = mat('#bfb6a6');
function house(x,z,opts={}){
 const {home=false,flip=false,wall='#e6dec9',roof='#6a7964'}=opts;const g=new THREE.Group();g.position.set(x,0,z);if(flip)g.rotation.y=Math.PI;scene.add(g);const wallMat=mat(wall,{map:plasterTexture}),roofMat=mat(roof);const w=13,d=10,h=5;
 box(g,w,.3,d,0,.15,0,materials.cream);
 cameraSolid(box(g,w,h,.35,0,2.7,d/2,wallMat));
 cameraSolid(box(g,.35,h,d,-w/2,2.7,0,wallMat));cameraSolid(box(g,.35,h,d,w/2,2.7,0,wallMat));
 if(home){cameraSolid(box(g,4.8,h,.35,-4.1,2.7,-d/2,wallMat));cameraSolid(box(g,4.8,h,.35,4.1,2.7,-d/2,wallMat));cameraSolid(box(g,3.4,1.6,.35,0,4.4,-d/2,wallMat));box(g,3.1,.09,1.2,0,.24,-5.15,materials.wood);}
 else {cameraSolid(box(g,w,h,.35,0,2.7,-d/2,wallMat));box(g,2.1,3,.1,0,1.8,-5.22,materials.wood);}
 for(const wx of [-4.2,4.2]) {
   box(g,2.4,2.15,.14,wx,3,-5.22,materials.white);
   box(g,1.95,1.7,.14,wx,3,-5.31,materials.window);
   box(g,.09,1.7,.16,wx,3,-5.4,materials.white);
   box(g,1.95,.09,.16,wx,3,-5.4,materials.white);
   box(g,.18,1.45,.02,wx-.72,3,-5.41,glassHighlight,false);
   box(g,2.55,.16,.45,wx,1.92,-5.4,stoneDetail);
 }
 // Framed side glazing and a low base course make the buildings read from
 // more than one angle, while retaining the same overall house designs.
 for (const side of [-1,1]) {
   box(g,.14,1.85,2.4,side*6.58,3,.5,materials.white);
   box(g,.16,1.55,2.05,side*6.67,3,.5,materials.window);
   box(g,.18,1.55,.09,side*6.77,3,.5,materials.white);
   box(g,.3,.45,9.9,side*6.58,.46,0,stoneDetail);
 }
 // A continuous stone base and shadow line give the existing facade depth.
 for(const side of [-1,1]){
   box(g,4.45,.48,.14,side*4.25,.51,-5.2,stoneDetail);
   box(g,.12,4.1,.13,side*6.32,2.55,-5.23,materials.cream);
 }
 box(g,12.6,.14,.25,0,5.05,-5.19,materials.cream);
 box(g,.24,3.35,.3,-1.35,1.9,-5.27,materials.cream);
 box(g,.24,3.35,.3,1.35,1.9,-5.27,materials.cream);
 box(g,2.95,.22,.3,0,3.55,-5.27,materials.cream);
 box(g,3.7,.12,.8,0,.18,-6.55,stoneDetail,false);
 // Repeated low-rise forms with layered modern details, not team colors.
 const roofMesh=cameraSolid(box(g,14.1,.38,11.2,0,5.4,0,roofMat));home&&homeRoofs.push(roofMesh);
 const cap=cameraSolid(box(g,13.4,.25,10.6,0,5.7,0,materials.cream));home&&homeRoofs.push(cap);
 // Set-back upper storey, deep window frames and a simple balcony give the
 // houses a common architectural language without repeating team colours.
 function upperBox(w,h,d,x,y,z,material) {
   const part=box(g,w,h,d,x,y,z,material); if(home) homeRoofs.push(part); return part;
 }
 upperBox(10.8,3.25,7.5,0,7.4,.85,wallMat);
 upperBox(11.5,.3,8.2,0,9.15,.85,materials.cream);
 upperBox(11.3,.16,.35,0,9.36,-3.14,roofMat);
 for(const side of [-1,1]) upperBox(.18,3.05,.2,side*5.25,7.45,-2.99,materials.cream);
 upperBox(4.7,.18,1.45,-2.5,5.95,-3.55,materials.cream);
 upperBox(4.6,.12,.15,-2.5,7.05,-4.25,roofMat);
 for (const xx of [-4.55,-3.5,-2.5,-1.5,-.45]) upperBox(.1,1.1,.1,xx,6.5,-4.25,roofMat);
 for (const xx of [-2.5,2.5]) {
   upperBox(2.55,2,.16,xx,7.5,-2.94,materials.white);
   upperBox(2.25,1.72,.18,xx,7.5,-3.04,materials.window);
   upperBox(.1,1.72,.2,xx,7.5,-3.15,materials.white);
   upperBox(.18,1.45,.03,xx-.8,7.5,-3.16,glassHighlight);
 }
 for (const sx of [-1,1]) {
   box(g,.32,4.7,.32,sx*6.1,2.65,-5.2,materials.cream);
   box(g,2.7,.18,.55,sx*4.2,1.9,-5.38,materials.wood);
   // Each house has two small garden beds, leaving the central entrance open.
   box(g,4.5,.12,2.2,sx*4.3,.1,-7.5,materials.grass,false);
   cameraSolid(box(g,3.2,.34,.45,sx*4.3,.3,-8.35,materials.cream));
   const direction=flip?-1:1;
   obstacles.addRectangle(x+direction*sx*4.3,z-direction*8.35,3.2,.65);
   for (const dx of [-.95,0,.95]) {
     const plant = new THREE.Mesh(gardenPlant, gardenLeaf);
     plant.position.set(sx*4.3+dx,.62,-8.35);
     plant.scale.set(.85,1.05,.82).multiplyScalar(.8+((Math.abs(x)+Math.abs(z)+Math.round(dx*10)+20)%4)*.12); g.add(plant);cameraSolid(plant);
   }
 }
 box(g,3.8,.26,1.45,0,3.65,-5.75,materials.cream);
 box(g,3.4,.11,.14,0,3.48,-6.38,roofMat);
 box(g,.5,.16,.32,1.0,3.42,-6.12,fixtureMaterial,false);
 lightSources.push({x:x+(flip?-1:1),y:3.3,z:z+(flip?6.1:-6.1),intensity:24,range:15,poolY:.25,poolSize:7,haloSize:1.1});
 // Timber accent fins add texture and depth without image-heavy assets.
 for (const xx of [-.9,-.6,-.3,0,.3,.6,.9]) box(g,.08,1.15,.09,xx,4.45,-5.24,materials.wood);
 box(g,15,.12,1.1,0,.12,-5.9,materials.sidewalk,false);
 if(home){
   box(g,4,.22,2.5,0,.34,-1,mat('#b8ba8b')); // rug
   cameraSolid(box(g,3,.6,1.3,-3.7,.65,2.7,mat('#a2ad8b')));cameraSolid(box(g,3,1,.4,-3.7,1.2,3.2,mat('#a2ad8b')));
   cameraSolid(box(g,1.5,.5,1,0,.65,1.2,materials.wood));cameraSolid(box(g,2.5,1.2,1.2,4.3,.9,3.4,materials.wood));box(g,2,.6,.15,0,3.2,4.77,materials.dark);
   obstacles.addRectangle(x-3.7,z+2.7,3,1.3);obstacles.addRectangle(x,z+1.2,1.5,1);obstacles.addRectangle(x+4.3,z+3.4,2.5,1.2);
   box(g,1.1,.12,.65,0,5.04,0,fixtureMaterial,false);
   lightSources.push({x,y:4.7,z,intensity:30,range:14,indoor:true,poolY:.32,poolSize:7,haloSize:1.2});
   // Interior remains intentionally simple for this visual prototype.
 }
 path(x,z);return g;
}
for (const plot of houses) house(plot.x, plot.z, plot);
// A few freestanding planters soften the more urban streetscape.
for(const [x,z] of [[-66,11.8],[-22,-11.8],[27,11.8],[64,-11.8]]) {
 cameraSolid(box(scene,2.2,.55,1.1,x,.28,z,materials.cream)); obstacles.addRectangle(x,z,2.2,1.1); shrub(x,z);
}
// Neighborhood center: a compact, walkable public square, with closed shop
// fronts as scenery. Shop functions and access are intentionally for later.
const plazaStone=mat('#ded5c5');
const plazaAccent=mat('#a99988');
const plazaDark=mat('#535b5a');
box(scene,44,.13,36,90,.07,28,plazaStone,false);
box(scene,44,.06,.3,90,.16,10.2,plazaAccent,false);
// Thin seams read as paving from a distance; shared instancing limits draw calls.
const pavingSeams = new THREE.InstancedMesh(unitBox, plazaAccent, 19);
const seamTransform = new THREE.Object3D();
for (let i=0;i<19;i++) {
 seamTransform.position.set(70+i*2.2,.145,28); seamTransform.scale.set(.025,.012,34);
 seamTransform.updateMatrix(); pavingSeams.setMatrixAt(i,seamTransform.matrix);
}
pavingSeams.receiveShadow=true; scene.add(pavingSeams);
for (const shop of storefronts) {
 const g=new THREE.Group(); g.position.set(shop.x,0,shop.z); scene.add(g);
 const walls=mat(shop.wall,{map:plasterTexture}), awning=mat(shop.accent);
 cameraSolid(box(g,12,8.5,9,0,4.25,0,walls));
 box(g,12.5,.35,9.6,0,8.7,0,materials.cream);
 box(g,12.2,.25,.65,0,4.65,-4.6,materials.cream);
 // Tall glazing is inset between pilasters; the door is a closed visual shell.
 box(g,10.6,3.6,.12,0,2.55,-4.56,materials.dark);
 for (const xx of [-3.6,0,3.6]) {
   box(g,3.25,3.15,.15,xx,2.6,-4.65,materials.window);
   box(g,.1,3.15,.18,xx,2.6,-4.76,materials.white);
   box(g,.22,2.65,.02,xx-1.2,2.6,-4.77,glassHighlight,false);
 }
 for (const xx of [-5.6,5.6]) box(g,.55,8.5,.55,xx,4.25,-4.55,materials.cream);
 box(g,10.4,.22,1.35,0,4.22,-5.15,awning);
 box(g,10.4,.15,.12,0,4.14,-5.85,materials.cream);
 for(const xx of [-4.5,0,4.5])box(g,.08,.09,1.15,xx,4.06,-5.16,materials.cream);
 box(g,.7,.13,.32,0,4.04,-5.4,fixtureMaterial,false);
 lightSources.push({x:shop.x,y:3.9,z:shop.z-5.5,intensity:30,range:16,poolY:.19,poolSize:8,haloSize:1.2});
 for (const xx of [-3.6,0,3.6]) {
   box(g,2.8,2.1,.14,xx,6.55,-4.57,materials.white);
   box(g,2.5,1.8,.16,xx,6.55,-4.66,materials.window);
   box(g,.08,1.8,.18,xx,6.55,-4.76,materials.white);
 }
 sign(g,shop.label,0,4.97,-4.94,4.8,.65,'#4d5653','#f7f0df');
}
// A modest tiered fountain and seating give the center an identifiable place.
cameraSolid(cyl(scene,plazaFeature.radius,plazaFeature.radius,.45,plazaFeature.x,.25,plazaFeature.z,plazaAccent,24));
cyl(scene,2.35,2.35,.1,plazaFeature.x,.53,plazaFeature.z,materials.window,24);
cyl(scene,.42,.65,1.25,plazaFeature.x,1.1,plazaFeature.z,materials.cream,12);
cyl(scene,1.1,.8,.16,plazaFeature.x,1.75,plazaFeature.z,materials.cream,16);
for (const [x,z] of [[75,25],[105,26],[78,36],[102,36]]) {
 cameraSolid(box(scene,2.6,.55,1.3,x,.34,z,materials.cream)); obstacles.addRectangle(x,z,2.6,1.3);
 box(scene,2.3,.12,1.05,x,.67,z,materials.grass,false);
 const bush=new THREE.Mesh(foliageGeometry,gardenLeaf); bush.position.set(x,1.05,z); bush.scale.set(.7,.6,.65); scene.add(bush);cameraSolid(bush);
}
// More clearly marked pedestrian crossings and low-key urban street furniture.
for (const crossing of [-68,70]) for(let z=-6;z<=6;z+=1.5) box(scene,3,.025,.7,crossing,.095,z,materials.roadline,false);
for (const x of [-106,-82,-58,-34,-10,14,38,62,86,110]) {
 for (const z of [-7.6,7.6]) box(scene,.12,.04,3.7,x,.15,z*1.18,materials.curb,false);
}
// A skyline beyond the playable test area suggests the scale of a future city.
// It is intentionally scenery rather than accessible new neighborhoods.
const backdropMaterials=[mat('#c6bdb0'),mat('#d9d2c5'),mat('#b9bdb9')];
const skylineBodies=[[],[],[]], skylineRoofs=[], skylineWindows=[];
for (const side of [-1,1]) for(let i=0;i<9;i++) {
 const x=-140+i*35, z=side*82, height=13+(i%3)*5;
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
// Every fixture retains a subtle visible halo and pool of light at night,
// independently of the player's location.
function radialGlowTexture() {
 const canvas=document.createElement('canvas'); canvas.width=canvas.height=128;
 const context=canvas.getContext('2d'), gradient=context.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,'rgba(255,255,255,.85)');
 gradient.addColorStop(.2,'rgba(255,255,255,.55)');
 gradient.addColorStop(.5,'rgba(255,255,255,.12)');
 gradient.addColorStop(1,'rgba(255,255,255,0)');
 context.fillStyle=gradient; context.fillRect(0,0,128,128);
 return new THREE.CanvasTexture(canvas);
}
const lightEffects=createLightEffects(lightSources,radialGlowTexture());
const fixtureLighting=createFixtureLighting(lightSources);
scene.add(lightEffects.group,fixtureLighting.group);
// The reserved stadium site, deliberately left unbuilt.
box(scene,36,.08,25,84,.03,-36,mat('#b6c49b'),false);box(scene,36,.05,.16,84,.11,-23.5,materials.cream,false);box(scene,36,.05,.16,84,.11,-48.5,materials.cream,false);
for(let x=66;x<=102;x+=4){cameraSolid(cyl(scene,.07,.07,1.2,x,.6,-23.5,materials.wood,8));obstacles.addCircle(x,-23.5,.07)}
sign(scene,'FUTURE STADIUM',84,3,-23.35,10,1.8,'#425a42');for(const x of [80,88]){cameraSolid(box(scene,.2,2,.2,x,1,-23.5,materials.wood));obstacles.addCircle(x,-23.5,.15);}
// Decorative park / road furniture.
function bench(x,z){cameraSolid(box(scene,3,.2,.7,x,.85,z,materials.wood));cameraSolid(box(scene,3,.75,.15,x,1.3,z+.28,materials.wood));for(const dx of [-1.1,1.1])box(scene,.15,.8,.15,x+dx,.45,z,materials.dark);obstacles.addRectangle(x,z,3,.7)}bench(-11,12);bench(18,-12);bench(81,29);bench(99,29);
// Fixed default appearance; customization and accounts are intentionally later.
const {group:avatar,upperBody,leftArm,rightArm,leftLeg,rightLeg}=createVisitor();
const nameLabel=createNameLabel(); avatar.add(nameLabel.sprite);scene.add(avatar);
const walkCycle=createWalkCycle();
const car=new THREE.Group();scene.add(car);box(car,2.8,.65,5,0,.9,0,materials.car);box(car,2.5,.85,2.6,0,1.62,-.15,materials.car);box(car,2.15,.6,.08,0,1.65,1.19,materials.window);box(car,2.15,.6,.08,0,1.65,-1.49,materials.window);for(const s of [-1,1]){box(car,.08,.6,2.2,s*1.27,1.65,-.15,materials.window);for(const z of [-1.55,1.55]){const wheel=cyl(car,.48,.48,.3,s*1.4,.52,z,materials.tire,16);wheel.rotation.z=Math.PI/2;}}box(car,2,.2,.08,0,.98,2.53,materials.cream);box(car,2,.16,.08,0,.98,-2.53,mat('#bd6e5e'));
// Buildings, furniture and scenery share the same ground-level collision checks.
function staticBlocked(x,z,carMode=false){return isLayoutBlocked(x,z,carMode)||obstacles.blocks(x,z,carMode?.25:.3);}
function walkBlocked(x,z){return staticBlocked(x,z)||carContains(x,z,state.carPos,car.rotation.y);}
function carBlocked(position,angle){
 if(staticBlocked(position.x,position.z,true)||obstacles.overlapsRectangle(position.x,position.z,2.8,5,angle))return true;
 return carFootprint(position,angle).some(p=>Math.abs(p.x)>bounds.x||Math.abs(p.z)>bounds.z||staticBlocked(p.x,p.z));
}
const state={position:new THREE.Vector3(home.x+9,0,16),carPos:new THREE.Vector3(8,0,3),carAngle:Math.PI/2,speed:0,yaw:Math.PI,pitch:-.12,third:true,driving:false,phone:false,welcoming:true};
car.position.copy(state.carPos);car.rotation.y=state.carAngle;avatar.position.copy(state.position);
const keys={};let joy={x:0,y:0};let lastTime=performance.now(), toastTimer;const gamepadPrev={};
const worldClock=createWorldClock();
const clockPanel=$('#clock-panel'), clockButton=$('#clock-btn'), clockSlider=$('#clock-slider'), clockInput=$('#clock-input');
let clockOpen=false, draggingClock=false, nextLightingUpdate=0;
function showClock(open) {
 clockOpen=open; clockPanel.classList.toggle('hidden',!open); clockButton.setAttribute('aria-expanded',String(open));
 if(open){document.exitPointerLock?.(); Object.keys(keys).forEach(key=>keys[key]=false); joy={x:0,y:0};}
 else { draggingClock=false; clockButton.focus(); }
 nextLightingUpdate=0;
}
function setPreviewTime(minutes) {worldClock.setPreview(minutes); nextLightingUpdate=0;}
clockButton.addEventListener('click',()=>showClock(!clockOpen));
$('#clock-close').addEventListener('click',()=>showClock(false));
$('#clock-live').addEventListener('click',()=>{worldClock.useCairo();nextLightingUpdate=0;});
clockSlider.addEventListener('pointerdown',()=>{draggingClock=true});
window.addEventListener('pointerup',()=>{draggingClock=false});
clockSlider.addEventListener('pointercancel',()=>{draggingClock=false});
clockSlider.addEventListener('input',()=>setPreviewTime(Number(clockSlider.value)));
clockInput.addEventListener('change',()=>{const value=parseClockInput(clockInput.value); if(value!==null)setPreviewTime(value); else clockInput.value=clockInputValue(worldClock.minutes());});
clockPanel.querySelectorAll('[data-clock-time]').forEach(button=>button.addEventListener('click',()=>setPreviewTime(Number(button.dataset.clockTime))));
function refreshClockUI(minutes) {
 const label=formatClock(minutes), preview=worldClock.isPreview();
 $('#clock-display').textContent=label; $('#clock-large').textContent=label;
 $('#clock-mode').textContent=preview?'PREVIEW':'CAIRO LIVE';
 $('#clock-mode').classList.toggle('preview',preview);
 $('#clock-description').textContent=preview?'Preview time · advancing at normal speed.':'Following Cairo time. Sunrise 6:00 AM · Sunset 6:00 PM.';
 clockButton.setAttribute('aria-label',`${label}, ${preview?'preview time':'Cairo time'}. Open world clock`);
 if(!draggingClock) clockSlider.value=String(Math.floor(minutes));
 if(document.activeElement!==clockInput) clockInput.value=clockInputValue(minutes);
 $('#clock-live').disabled=!preview;
}

function notify(text){const t=$('#toast');t.textContent=text;t.classList.remove('hidden');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.add('hidden'),2400)}
function toggleCamera(){state.third=!state.third;notify(state.third?'Third-person view':'First-person view')}
function openPhone(){state.phone=true;document.exitPointerLock?.();$('#phone-wrap').classList.remove('hidden');if(!$('#phone-frame').src)$('#phone-frame').src='https://zex-system.web.app/';}
function closePhone(){state.phone=false;$('#phone-wrap').classList.add('hidden')}
function interact(){if(state.phone||state.welcoming)return;if(state.driving){const exit=findCarExit(state.carPos,state.carAngle,walkBlocked,bounds);if(!exit){notify('Move the car to a clear spot before exiting');return}state.driving=false;state.speed=0;state.position.set(exit.x,0,exit.z);notify('You left the car');}else if(state.position.distanceTo(state.carPos)<5){state.driving=true;state.carAngle=car.rotation.y;state.yaw=state.carAngle+Math.PI;notify('You are driving');}else notify('Walk closer to the car to enter');}
$('#camera-btn').onclick=toggleCamera;$('#touch-view').onclick=toggleCamera;$('#phone-btn').onclick=openPhone;$('#close-phone').onclick=closePhone;$('#touch-interact').onclick=interact;
const visitorInput=$('#visitor-name-input');
visitorInput.addEventListener('input',()=>visitorInput.setCustomValidity(''));
$('#help-btn').onclick=()=>{state.welcoming=true;document.exitPointerLock?.();$('#welcome').classList.remove('hidden')};
$('#visitor-form').addEventListener('submit',e=>{
 e.preventDefault();
 const {name,error}=validateVisitorName(visitorInput.value);
 if(error){visitorInput.setCustomValidity(error);visitorInput.reportValidity();return;}
 visitorInput.value=name; nameLabel.setName(name);
 state.welcoming=false;$('#welcome').classList.add('hidden');
 notify(matchMedia('(pointer: coarse)').matches?'Drag the world to look around':'Click the world to look around');
});
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&state.phone){closePhone();return}
 if(e.code==='Escape'&&clockOpen){showClock(false);return}
 if(e.target instanceof Element && (e.target.closest('#clock-panel, input, textarea, select, [contenteditable=true]') || (e.code==='Space' && e.target.closest('button,a')))) return;
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)&&!state.phone)e.preventDefault();
 if(!e.repeat){if(state.welcoming||state.phone)return;if(e.code==='KeyE')interact();if(e.code==='KeyV')toggleCamera();if(e.code==='KeyP')openPhone();}keys[e.code]=true
});window.addEventListener('keyup',e=>keys[e.code]=false);window.addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=false);joy={x:0,y:0}});
renderer.domElement.addEventListener('click',()=>{if(!state.phone&&!state.welcoming&&matchMedia('(pointer:fine)').matches)renderer.domElement.requestPointerLock?.()});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!state.phone){state.yaw-=e.movementX*.0025;state.pitch=THREE.MathUtils.clamp(state.pitch-e.movementY*.002,-.8,.65)}});
let lookTouch=null;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'&&!state.phone&&!state.welcoming){lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture(e.pointerId)}});renderer.domElement.addEventListener('pointermove',e=>{if(lookTouch&&lookTouch.id===e.pointerId){state.yaw-=(e.clientX-lookTouch.x)*.005;state.pitch=THREE.MathUtils.clamp(state.pitch-(e.clientY-lookTouch.y)*.004,-.8,.65);lookTouch.x=e.clientX;lookTouch.y=e.clientY}});renderer.domElement.addEventListener('pointerup',()=>lookTouch=null);renderer.domElement.addEventListener('pointercancel',()=>lookTouch=null);
const joystick=$('#joystick'),stick=$('#stick');let joyId=null;function moveJoy(e){const r=joystick.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),len=Math.max(1,Math.hypot(x,y));joy={x:x/len,y:y/len};stick.style.transform=`translate(${joy.x*30}px, ${joy.y*30}px)`}joystick.addEventListener('pointerdown',e=>{joyId=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoy(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyId)moveJoy(e)});function resetJoy(){joyId=null;joy={x:0,y:0};stick.style.transform=''}joystick.addEventListener('pointerup',resetJoy);joystick.addEventListener('pointercancel',resetJoy);
function gamepadInput(dt){const gp=navigator.getGamepads?.()[0];if(!gp||state.welcoming)return {x:0,y:0};const dead=v=>Math.abs(v)>.18?v:0;state.yaw-=dead(gp.axes[2]||0)*2*dt;state.pitch=THREE.MathUtils.clamp(state.pitch-dead(gp.axes[3]||0)*1.4*dt,-.8,.65);for(const [i,fn] of [[0,interact],[1,toggleCamera],[3,()=>state.phone?closePhone():openPhone()]]){const pressed=gp.buttons[i]?.pressed;if(pressed&&!gamepadPrev[i])fn();gamepadPrev[i]=pressed}return{x:dead(gp.axes[0]||0),y:dead(gp.axes[1]||0)}}
const cameraRay=new THREE.Raycaster();
function keepCameraOutside(target,position){
 const direction=position.clone().sub(target), distance=direction.length();
 if(distance<.01)return position;
 cameraRay.set(target,direction.normalize());cameraRay.near=.05;cameraRay.far=distance;
 const hit=cameraRay.intersectObjects(cameraObstacles,false).find(item=>item.object.visible);
 return hit ? target.clone().addScaledVector(direction,Math.max(.18,hit.distance-.25)) : position;
}
function update(dt){
 const gp=gamepadInput(dt);let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x+gp.x;let y=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+joy.y+gp.y;if(state.phone||state.welcoming){x=0;y=0}
 const previousX=state.position.x, previousZ=state.position.z;
 if(state.driving){const accel=-y;state.speed=THREE.MathUtils.damp(state.speed,accel*11,accel?1.8:3,dt);const nextAngle=state.carAngle-x*dt*1.25*Math.min(1,Math.abs(state.speed)/2)*Math.sign(state.speed||1);const next={x:state.carPos.x+Math.sin(nextAngle)*state.speed*dt,z:state.carPos.z+Math.cos(nextAngle)*state.speed*dt};if(!carBlocked(next,nextAngle)){state.carPos.x=next.x;state.carPos.z=next.z;state.carAngle=nextAngle}else state.speed=0;car.position.copy(state.carPos);car.rotation.y=state.carAngle;avatar.visible=false;}
 else {const len=Math.hypot(x,y);if(len>.05){x/=Math.max(1,len);y/=Math.max(1,len);const sin=Math.sin(state.yaw),cos=Math.cos(state.yaw);const nextX=state.position.x+(cos*x+sin*y)*5*dt, nextZ=state.position.z+(-sin*x+cos*y)*5*dt;if(!walkBlocked(nextX,state.position.z))state.position.x=nextX;if(!walkBlocked(state.position.x,nextZ))state.position.z=nextZ;state.position.x=THREE.MathUtils.clamp(state.position.x,-bounds.x,bounds.x);state.position.z=THREE.MathUtils.clamp(state.position.z,-bounds.z,bounds.z);avatar.rotation.y=Math.atan2(cos*x+sin*y,-sin*x+cos*y)}avatar.position.copy(state.position);avatar.visible=state.third;}
 const distance=state.driving?0:Math.hypot(state.position.x-previousX,state.position.z-previousZ);
 const gait=walkCycle(distance,dt);leftLeg.rotation.x=gait.swing;rightLeg.rotation.x=-gait.swing;leftArm.rotation.x=-gait.swing*.75;rightArm.rotation.x=gait.swing*.75;
 // A small counter-sway softens the existing walk without changing the controls.
 upperBody.rotation.z=-gait.swing*.035;upperBody.rotation.x=Math.abs(gait.swing)*.025;
 upperBody.scale.y=1+Math.sin(performance.now()*.0018)*.0025;
 if(!state.driving)avatar.position.y=state.position.y-groundedWalkOffset(gait.swing)+gait.bob*.08;
 const inside=!state.driving&&isInsideHome(state.position.x,state.position.z);homeRoofs.forEach(m=>m.visible=!inside);
 const target=(state.driving?state.carPos:state.position).clone().add(new THREE.Vector3(0,state.driving?1.5:1.65,0));const yaw=state.yaw;const pitch=state.pitch;const dir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 const desired=target.clone();if(state.third){desired.addScaledVector(dir,inside?-3.2:state.driving?-10:-7);desired.y+=inside?.6:state.driving?2.8:2;desired.y=Math.max(1.5,desired.y)}else if(state.driving){desired.y+=.25;desired.addScaledVector(dir,.25)}
 const smoothed=camera.position.clone().lerp(desired,1-Math.exp(-8*dt));
 camera.position.copy(state.third?keepCameraOutside(target,smoothed):smoothed);camera.lookAt(target.clone().addScaledVector(dir,inside?8:14));
 const nearCar=state.position.distanceTo(state.carPos)<5;const touchButton=$('#touch-interact');touchButton.classList.toggle('hidden',!state.driving&&!nearCar);touchButton.textContent=state.driving?'EXIT':'ENTER';touchButton.setAttribute('aria-label',state.driving?'Exit car':'Enter car');const prompt=$('#prompt');if(!state.phone&&!state.welcoming&&(state.driving||nearCar)){prompt.textContent=state.driving?'E / A · EXIT CAR':'E / A · ENTER CAR';prompt.classList.remove('hidden')}else prompt.classList.add('hidden');
 $('#status-text').textContent=state.driving?'OUT FOR A DRIVE':inside?'AT HOME':'EXPLORING ON FOOT';$('#area-label').textContent=inside?'Your home · Zemary X':state.position.x>68&&state.position.z>10?'Neighborhood center · Zemary X':'Zemary X · Local';$('#crosshair').classList.toggle('hidden',state.third||state.phone||state.welcoming);
}
const blendColor = (target, a, b, t) => target.set(a).lerp(new THREE.Color(b), t);
// The sun is on the horizon at 06:00 and 18:00; the moon follows the
// complementary night arc. They are visual discs, not additional light sources.
const celestialDirection=new THREE.Vector3();
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(4.5,16,12),new THREE.MeshBasicMaterial({color:'#fff1cd',fog:false,depthWrite:false}));
const moonDisc=new THREE.Mesh(new THREE.SphereGeometry(3.3,16,12),new THREE.MeshBasicMaterial({color:'#d6e1eb',fog:false,depthWrite:false}));
scene.add(sunDisc,moonDisc);
function updateLighting(now) {
 if (now < nextLightingUpdate) return;
 nextLightingUpdate = now + 250;
 const {a,b,t,minute} = lightingAt(worldClock.minutes());
 const mix = key => THREE.MathUtils.lerp(a[key],b[key],t);
 const night=mix('night');
 refreshClockUI(minute);
 blendColor(scene.background,a.sky,b.sky,t); scene.fog.color.copy(scene.background);
 blendColor(sun.color,a.sun,b.sun,t); blendColor(hemi.color,a.hemi,b.hemi,t);
 blendColor(hemi.groundColor,a.ground,b.ground,t);
 sun.intensity=mix('sunPower'); hemi.intensity=mix('hemiPower');
 const {daytime,x,y,z}=celestialAt(minute);
 celestialDirection.set(x,y,z).normalize();
 const anchor=state.driving?state.carPos:state.position;
 sun.target.position.set(anchor.x,0,anchor.z);
 sun.position.set(anchor.x+celestialDirection.x*75,Math.max(4,celestialDirection.y*75),anchor.z+celestialDirection.z*75);
 sunDisc.visible=daytime; moonDisc.visible=!daytime;
 materials.window.emissiveIntensity=night*.38;
 fixtureMaterial.emissiveIntensity=night*2.4;
 lightEffects.setNight(night);
 fixtureLighting.setNight(night);
}
scene.updateMatrixWorld(true);
function frame(now){
 const dt=Math.min((now-lastTime)/1000,.05);lastTime=now;
 update(dt);updateLighting(now);
 const disc=sunDisc.visible?sunDisc:moonDisc;
 disc.position.copy(camera.position).addScaledVector(celestialDirection,220);
 lightEffects.faceCamera(camera);
 renderer.render(scene,camera);requestAnimationFrame(frame);
}requestAnimationFrame(frame);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight)});
