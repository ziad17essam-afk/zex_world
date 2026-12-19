// Lightweight 2D collision for ground-level movement, not a full physics engine.
// Vertical decoration and traversable surfaces intentionally aren't registered.
export function createObstacleRegistry() {
  const obstacles=[];
  return {
    addCircle(x,z,radius) { obstacles.push({type:'circle',x,z,radius}); },
    addRectangle(x,z,width,depth,angle=0) { obstacles.push({type:'rectangle',x,z,width,depth,angle}); },
    // Full oriented footprint overlap: sampling only the corners misses narrow
    // poles or planters between sample points and objects under the car.
    overlapsRectangle(x,z,width,depth,angle=0) {
      const c=Math.cos(angle),s=Math.sin(angle);
      const axes=[[c,-s],[s,c]];
      return obstacles.some(o=>{
        const dx=o.x-x,dz=o.z-z;
        if(o.type==='circle') {
          const localX=c*dx-s*dz,localZ=s*dx+c*dz;
          const outsideX=Math.max(Math.abs(localX)-width/2,0);
          const outsideZ=Math.max(Math.abs(localZ)-depth/2,0);
          return outsideX*outsideX+outsideZ*outsideZ<o.radius*o.radius;
        }
        const oc=Math.cos(o.angle),os=Math.sin(o.angle);
        const otherAxes=[[oc,-os],[os,oc]];
        return [...axes,...otherAxes].every(([ax,az])=>{
          const distance=Math.abs(dx*ax+dz*az);
          const a=width/2*Math.abs(axes[0][0]*ax+axes[0][1]*az)+depth/2*Math.abs(axes[1][0]*ax+axes[1][1]*az);
          const b=o.width/2*Math.abs(otherAxes[0][0]*ax+otherAxes[0][1]*az)+o.depth/2*Math.abs(otherAxes[1][0]*ax+otherAxes[1][1]*az);
          return distance<a+b;
        });
      });
    },
    blocks(x,z,padding=0) {
      return obstacles.some(o => {
        const dx=x-o.x,dz=z-o.z;
        if(o.type==='circle') return dx*dx+dz*dz<(o.radius+padding)**2;
        const c=Math.cos(o.angle),s=Math.sin(o.angle);
        const localX=c*dx-s*dz,localZ=s*dx+c*dz;
        // Rounded expansion around rectangle corners prevents snagging.
        const outsideX=Math.max(Math.abs(localX)-o.width/2,0);
        const outsideZ=Math.max(Math.abs(localZ)-o.depth/2,0);
        return outsideX*outsideX+outsideZ*outsideZ<padding*padding ||
          (Math.abs(localX)<o.width/2 && Math.abs(localZ)<o.depth/2);
      });
    },
  };
}

export function carContains(x,z,position,angle,padding=.3) {
  const dx=x-position.x,dz=z-position.z,c=Math.cos(angle),s=Math.sin(angle);
  const localX=c*dx-s*dz,localZ=s*dx+c*dz;
  return Math.abs(localX)<1.4+padding && Math.abs(localZ)<2.5+padding;
}

// Sample the perimeter, not just the center, so the car cannot drive its nose
// through objects. A small margin leaves room to slide around obstacles.
export function carFootprint(position,angle) {
  const c=Math.cos(angle),s=Math.sin(angle),points=[];
  for(const [x,z] of [[0,0],[-1.4,-2.5],[1.4,-2.5],[-1.4,2.5],[1.4,2.5],[0,-2.5],[0,2.5],[-1.4,0],[1.4,0]])
    points.push({x:position.x+c*x+s*z,z:position.z-s*x+c*z});
  return points;
}

export function findCarExit(position,angle,isBlocked,bounds) {
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const [x,z] of [[2.35,0],[-2.35,0],[0,3.45],[0,-3.45],[2.35,3],[-2.35,3]]) {
    const point={x:position.x+c*x+s*z,z:position.z-s*x+c*z};
    if(Math.abs(point.x)<=bounds.x && Math.abs(point.z)<=bounds.z && !isBlocked(point.x,point.z)) return point;
  }
  return null;
}
