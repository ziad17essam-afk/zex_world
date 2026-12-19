import * as THREE from 'three';

export const MAX_NAME_LENGTH = 24;

// Names are temporary, never inserted as HTML or uploaded to a server.
export function normalizeVisitorName(value) {
  return String(value).replace(/[\p{Cc}]/gu, '').replace(/\s+/gu, ' ').trim();
}

export function validateVisitorName(value) {
  const name=normalizeVisitorName(value);
  if(!name) return {name, error:'Please enter a visitor name.'};
  if(Array.from(name).length>MAX_NAME_LENGTH) return {name, error:`Please use at most ${MAX_NAME_LENGTH} characters.`};
  return {name, error:''};
}

export function createNameLabel(canvas = document.createElement('canvas')) {
  canvas.width=1024; canvas.height=128;
  const ctx=canvas.getContext('2d');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.SpriteMaterial({map:texture, transparent:true, depthWrite:false, toneMapped:false});
  const sprite=new THREE.Sprite(material);
  sprite.name='visitor-name';
  sprite.position.set(0,2.65,0);
  sprite.scale.set(3.2,.4,1);
  sprite.visible=false;
  function setName(name) {
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='round';
    let size=60;
    do { ctx.font=`700 ${size}px sans-serif`; if(ctx.measureText(name).width<=940) break; size-=2; } while(size>24);
    ctx.lineWidth=7; ctx.strokeStyle='rgba(22,25,23,.9)'; ctx.fillStyle='#fff';
    ctx.strokeText(name,512,64);ctx.fillText(name,512,64);
    texture.needsUpdate=true;
    sprite.visible=!!name;
  }
  return {sprite,setName};
}
