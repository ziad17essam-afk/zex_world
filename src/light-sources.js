import * as THREE from 'three';

// Every fixture has its own fixed light. No selection or intensity depends on
// the visitor's position. Individual shadows are disabled for performance.
export function createFixtureLighting(sources) {
  const group = new THREE.Group();
  const lights = sources.map(source => {
    const light = new THREE.PointLight('#ffd6a0', 0, source.range, 2);
    light.position.set(source.x, source.y, source.z);
    light.castShadow = false;
    group.add(light);
    return light;
  });
  group.visible = false;
  return {
    group,
    lights,
    setNight(amount) {
      const night = THREE.MathUtils.clamp(amount, 0, 1);
      group.visible = night > .001;
      lights.forEach((light, i) => { light.intensity = sources[i].intensity * night; });
    },
  };
}
