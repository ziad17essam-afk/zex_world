// Select nearby actual fixtures, rather than lighting arbitrary fixed positions.
// The small light pool avoids a point light and shadow map for every object.
export function nearestLightSources(sources, position, count = 4, maxDistance = 28) {
  return sources.map(source => ({ source, distance: (source.x-position.x)**2 + (source.y-position.y)**2 + (source.z-position.z)**2 }))
    .filter(item => item.distance <= maxDistance ** 2)
    .sort((a,b) => a.distance-b.distance)
    .slice(0,count)
    .map(item => item.source);
}
