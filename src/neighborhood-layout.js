// A larger provisional footprint. Detailed neighborhood planning is still point 4.
export const bounds = { x: 120, z: 60 };
export const houses = [
  { x: -42, z: 29, home: true },
  { x: 0, z: 29, wall: '#e6d1b7', roof: '#988979' },
  { x: 44, z: 29, wall: '#dfdfcb', roof: '#7e8d78' },
  { x: -47, z: -32, flip: true, wall: '#e8dcc7', roof: '#7f8976' },
  { x: 2, z: -32, flip: true, wall: '#d6ddd0', roof: '#6e8072' },
];
export const home = houses[0];
export const storefronts = [
  { x: 77, z: 45, label: 'BAKERY', wall: '#e5d6c8', accent: '#ad7762' },
  { x: 90, z: 45, label: 'CAFE', wall: '#e9e4d8', accent: '#827662' },
  { x: 103, z: 45, label: 'MARKET', wall: '#d7d6cd', accent: '#7e8990' },
];
export const plazaFeature = { x: 90, z: 30, radius: 2.8 };

export function isInsideHome(x, z) {
  return Math.abs(x-home.x)<6.3 && z>home.z-4.9 && z<home.z+5;
}

export function isBlocked(x, z, carMode = false) {
  const pad = carMode ? 1.4 : .3;
  if (storefronts.some(shop => Math.abs(x-shop.x)<6.1+pad && Math.abs(z-shop.z)<4.5+pad)) return true;
  if (Math.hypot(x-plazaFeature.x, z-plazaFeature.z)<plazaFeature.radius+pad) return true;
  for (const house of houses) {
    const dx=x-house.x, dz=z-house.z;
    if (Math.abs(dx)>=6.5+pad || Math.abs(dz)>=5+pad) continue;
    if (!house.home || carMode) return true;
    // The one accessible home keeps its existing front doorway clear.
    return Math.abs(dx)>6.5-pad || dz>5-pad || (dz < -5+pad && Math.abs(dx)>1.35);
  }
  return false;
}
