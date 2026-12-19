import * as THREE from 'three';

// Low-cost, always-present approximations of distant lamp glow. The separate
// nearby point-light pool still provides actual lighting on people and walls.
export function createLightEffects(sources, texture) {
  const geometry = new THREE.PlaneGeometry(1,1);
  const poolMaterial = new THREE.MeshBasicMaterial({map:texture,color:'#ffd69b',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const haloMaterial = new THREE.MeshBasicMaterial({map:texture,color:'#ffe0a9',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const pools = new THREE.InstancedMesh(geometry,poolMaterial,sources.length);
  const halos = new THREE.InstancedMesh(geometry,haloMaterial,sources.length);
  const group = new THREE.Group();
  const transform = new THREE.Object3D();
  pools.frustumCulled=false; halos.frustumCulled=false;
  pools.renderOrder=2; halos.renderOrder=3;
  sources.forEach((source,i)=>{
    const diameter=source.poolSize ?? 9;
    transform.position.set(source.x,source.poolY ?? .2,source.z);
    transform.rotation.set(-Math.PI/2,0,0); transform.scale.set(diameter,diameter,1);
    transform.updateMatrix(); pools.setMatrixAt(i,transform.matrix);
  });
  pools.instanceMatrix.needsUpdate=true;
  group.add(pools,halos);
  group.visible=false;
  return {
    group, pools, halos,
    setNight(amount) {
      const night=THREE.MathUtils.clamp(amount,0,1);
      group.visible=night>.001;
      poolMaterial.opacity=night*.48;
      haloMaterial.opacity=night*.82;
    },
    faceCamera(camera) {
      if (!group.visible) return;
      sources.forEach((source,i)=>{
        const size=source.haloSize ?? 1.5;
        transform.position.set(source.x,source.y+.16,source.z);
        transform.quaternion.copy(camera.quaternion); transform.scale.set(size,size,1);
        transform.updateMatrix(); halos.setMatrixAt(i,transform.matrix);
      });
      halos.instanceMatrix.needsUpdate=true;
    },
  };
}
