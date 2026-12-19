// Shared by the scenery and collision code. Shops are decorative, not interiors.
export const storefronts = [
  { x: 47, z: 38, label: 'BAKERY', wall: '#e5d6c8', accent: '#ad7762' },
  { x: 60, z: 38, label: 'CAFE', wall: '#e9e4d8', accent: '#827662' },
  { x: 73, z: 38, label: 'MARKET', wall: '#d7d6cd', accent: '#7e8990' },
];

export const plazaFeature = { x: 60, z: 23, radius: 2.8 };

export function isNeighborhoodFeatureBlocked(x, z, padding = 0) {
  if (storefronts.some(shop => Math.abs(x - shop.x) < 6.1 + padding && Math.abs(z - shop.z) < 4.5 + padding)) return true;
  return Math.hypot(x - plazaFeature.x, z - plazaFeature.z) < plazaFeature.radius + padding;
}
