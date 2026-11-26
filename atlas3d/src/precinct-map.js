// Both canvas views use the same registered footprints as the three-dimensional scene.
import { precinctFootprints, precinctLandmarks, precinctPaths, precinctSurfaces, taiheGateLinks } from './precincts';
import { JINSHUI_BRIDGES, PALACE_MOAT, RIVER_BANKS } from './jinshui';

const layers = new Map();
let prepared = false;

function layer(name) {
  if (!layers.has(name)) layers.set(name, new Path2D());
  return layers.get(name);
}

function traceRing(path, points, hole = false) {
  // Normalise winding so separate polygons can share a canvas path and still retain holes.
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const reverse = (area < 0) !== hole;
  for (let i = 0; i < points.length; i++) {
    const p = points[reverse ? points.length - 1 - i : i];
    if (i) path.lineTo(p[0], p[1]); else path.moveTo(p[0], p[1]);
  }
  path.closePath();
}

function prepare() {
  if (prepared) return;
  for (const surface of precinctSurfaces) {
    const path = layer(surface.kind);
    traceRing(path, surface.ring);
    for (const hole of surface.holes) traceRing(path, hole, true);
  }
  for (const route of precinctPaths) {
    const path = layer(route.bridge ? 'bridges' : 'paths');
    route.points.forEach(([x, z], i) => i ? path.lineTo(x,z) : path.moveTo(x,z));
  }
  for (const building of precinctFootprints) {
    const color = building.kind === 'wall' ? 'walls' : building.gold ? 'gold' : 'slate';
    if(building.sideGate){
      // The cross-shaped OSM outline is the landing and stairs, not a roof.
      traceRing(layer('gateStone'),building.ring);
      for(const step of building.sideGate.treads)traceRing(layer('stairJoints'),step.ring);
      const [x,z,w,d,a]=building.parts[0],c=Math.cos(a),s=Math.sin(a);
      const roof=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);
      traceRing(layer(color),roof);
    }else traceRing(layer(color), building.ring);
    if (building.kind === 'wall' || ['flat', 'ruin', 'pyramid'].includes(building.roof)) continue;
    const ridges = layer(color + 'Ridges');
    for (const [x,z,width,depth,angle] of building.parts) {
      const half = building.roof === 'gable' ? width*.45 : Math.max(0,(width-depth*.72)*.49);
      if (half < 1.6) continue;
      const dx = Math.cos(angle)*half, dz = Math.sin(angle)*half;
      ridges.moveTo(x-dx,z-dz); ridges.lineTo(x+dx,z+dz);
    }
  }
  for(const link of taiheGateLinks){
    layer('gold').rect(link.x-link.width/2,link.z-link.depth/2,link.width,link.depth);
    const ridge=layer('goldRidges');
    ridge.moveTo(link.x-link.width/2,link.z);ridge.lineTo(link.x+link.width/2,link.z);
  }
  traceRing(layer('moat'),PALACE_MOAT.ring);
  for(const deck of PALACE_MOAT.decks)traceRing(layer('moatDecks'),deck.ring);
  const banks = RIVER_BANKS.map(p=>[p.x,p.north]).concat([...RIVER_BANKS].reverse().map(p=>[p.x,p.south]));
  traceRing(layer('jinshui'),banks);
  const crossing = layer('crossings');
  for (const bridge of JINSHUI_BRIDGES) {
    crossing.rect(bridge.x-bridge.width/2,bridge.z-bridge.length/2,bridge.width,bridge.length);
  }
  prepared = true;
}

// Callers supply the world X/Z-to-canvas transform. Paths are built only when a map is first viewed.
export function drawPrecinctMap(ctx, routeMap = false) {
  prepare();
  const fill = (key, color) => {
    if (layers.has(key)) { ctx.fillStyle=color; ctx.fill(layers.get(key)); }
  };
  const stroke = (key, color, width) => {
    if (layers.has(key)) { ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke(layers.get(key)); }
  };
  ctx.save();
  fill('court', routeMap?'#eee6cf':'#ded4be');
  fill('garden', routeMap?'#c5cbb0':'#afb991');
  fill('water','#88aaa6');
  stroke('paths',routeMap?'#f7efdc':'#eee4d1',2);
  stroke('bridges','#ded6bf',3.2);
  fill('gateStone',routeMap?'#dcd4be':'#d6ccba');
  if(!routeMap)stroke('stairJoints','#aaa394',.20);
  fill('walls',routeMap?'#b59980':'#ab7865');
  fill('slate',routeMap?'#b8b49d':'#898d80');
  fill('gold',routeMap?'#c7b28b':'#c59b58');
  if (!routeMap) {
    for (const [key,color] of [['slate','#677263'],['gold','#a47941']]) {
      ctx.save();
      ctx.clip(layers.get(key));
      stroke(key+'Ridges',color,.75);
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawMoatMap(ctx) {
  prepare();
  ctx.fillStyle='#84a5a1';ctx.fill(layers.get('moat'));
  ctx.fillStyle='#e0d7c1';ctx.fill(layers.get('moatDecks'));
}

export function drawJinshuiMap(ctx) {
  prepare();
  ctx.fillStyle='#86a9a5'; ctx.fill(layers.get('jinshui'));
  ctx.fillStyle='#e7ddc4'; ctx.fill(layers.get('crossings'));
}

const footprintsById = new Map(precinctFootprints.map(b => [b.id,b.ring]));
const sideLabels = precinctLandmarks.map(place => {
  const ring = footprintsById.get(place.id);
  const xs = ring.map(p=>p[0]), zs = ring.map(p=>p[1]);
  return { ...place, ring, minX:Math.min(...xs), maxX:Math.max(...xs), minZ:Math.min(...zs), maxZ:Math.max(...zs) };
});

// Locate a walker beside a façade, including a long gate/side hall whose centre is far away.
// Labels are limited to the named landmarks matched to the reference project's district records.
export function nearbyPrecinctLandmark(x,z,limit) {
  let best = limit*limit, nearest = null;
  for (const p of sideLabels) {
    const dx = Math.max(p.minX-x,0,x-p.maxX), dz = Math.max(p.minZ-z,0,z-p.maxZ);
    if (dx*dx+dz*dz >= best) continue;
    for (let i=0;i<p.ring.length;i++) {
      const a=p.ring[i],b=p.ring[(i+1)%p.ring.length],vx=b[0]-a[0],vz=b[1]-a[1];
      const t=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz || 1)));
      const d=(x-a[0]-t*vx)**2+(z-a[1]-t*vz)**2;
      if (d < best) { best=d;nearest=p; }
    }
  }
  return nearest;
}
