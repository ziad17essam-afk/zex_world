import * as THREE from 'three';

// Two front-facing planes instead of a single DoubleSide plane: viewing the
// rear face of one plane reverses its texture, including any text on it.
export function createReadableSign(texture, width, height) {
  const group = new THREE.Group();
  const geometry = new THREE.PlaneGeometry(width, height);
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.FrontSide });
  const front = new THREE.Mesh(geometry, material);
  const back = new THREE.Mesh(geometry, material);
  front.position.z = .01;
  back.position.z = -.01;
  back.rotation.y = Math.PI;
  group.add(front, back);
  return group;
}
