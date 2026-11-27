import * as T from 'three';
import data from './precincts.json';
import { tileBox } from './surfaces';

// The two banks and five bridge axes share the south court's map registration.
export const PALACE_MOAT = data.moat;
export const RIVER_BANKS = data.jinshui.banks.map(([x,north,south]) => ({x,north,south}));
export const JINSHUI_BRIDGES = data.jinshui.bridges.map(([,x,z,length],i) => ({
  x,z,length,width:i===2 ? 8.1 : 6.1,crest:i===2 ? 1.55 : 1.30
}));
const ground = .38;

function riverEdges(x) {
  if (x<RIVER_BANKS[0].x || x>RIVER_BANKS.at(-1).x) return null;
  const i=Math.max(1,RIVER_BANKS.findIndex(p=>p.x>=x));
  const a=RIVER_BANKS[i-1], b=RIVER_BANKS[i], t=(x-a.x)/(b.x-a.x);
  return [T.MathUtils.lerp(a.north,b.north,t),T.MathUtils.lerp(a.south,b.south,t)];
}
export function inJinshui(x,z,padding=0) {
  const banks=riverEdges(x);
  return banks && z>=banks[0]-padding && z<=banks[1]+padding;
}
// Index the few other water surfaces so walking tests stay local. A mapped
// bridge deck or crossing path takes precedence over the water below it.
function bounds(ring) {
  return {
    xmin:Math.min(...ring.map(p=>p[0])), xmax:Math.max(...ring.map(p=>p[0])),
    zmin:Math.min(...ring.map(p=>p[1])), zmax:Math.max(...ring.map(p=>p[1]))
  };
}
function inRing(ring,x,z) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i];
    if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
  }
  return inside;
}
const sideWater=data.surfaces.filter(area=>area.kind==='water').map(area=>({...area,...bounds(area.ring)}));
const sideCrossings=data.paths.filter(p=>p.bridge);
export function otherWaterBlocked(x,z) {
  // The central palace is completely inside the moat's landward bank.
  if((Math.abs(x)>357 || z< -461 || z>460) && inRing(PALACE_MOAT.ring,x,z))
    return !PALACE_MOAT.decks.some(deck=>inRing(deck.ring,x,z));
  const wet=sideWater.some(a=>x>=a.xmin && x<=a.xmax && z>=a.zmin && z<=a.zmax &&
    inRing(a.ring,x,z) && !a.holes.some(h=>inRing(h,x,z)));
  if(!wet)return false;
  return !sideCrossings.some(({points,width})=>points.some(([x1,z1],i)=>{
    if(!i)return false;
    const [x0,z0]=points[i-1],dx=x1-x0,dz=z1-z0;
    const t=T.MathUtils.clamp(((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz || 1),0,1);
    return (x-x0-t*dx)**2+(z-z0-t*dz)**2 < (width/2)**2;
  }));
}
function profile(bridge,dz) {
  const t=dz/(bridge.length/2);
  return ground+bridge.crest*Math.pow(Math.max(0,1-t*t),2);
}
export function bridgeHeight(x,z,radius=0) {
  for(const b of JINSHUI_BRIDGES){
    if(Math.abs(x-b.x)<=b.width/2-radius && Math.abs(z-b.z)<=b.length/2) return profile(b,z-b.z);
  }
  return null;
}

const ring=[...RIVER_BANKS.map(p=>[p.x,p.north]),...RIVER_BANKS.slice().reverse().map(p=>[p.x,p.south])];
const path=coords=>new T.Shape(coords.map(([x,z])=>new T.Vector2(x,-z)));
function layer(shape,height,depth,material,metres,piece) {
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false});
  g.rotateX(-Math.PI/2);tileBox(g,metres);
  piece(material,g,0,height-depth,0);
}

// The courtyard and grass have a channel cut into them. This exposes the water
// under the vaults and prevents the paving from filling the arch openings.
export function buildCourtAndBridges({box,piece}) {
  for(const [west,north,east,south,y,thick,material] of [
    [-439,-544,439,536,.1,1,'lawn'],
    [-348.5,-452,348.5,446,.21,.4,'brick']
  ]){
    const outline=path([[west,north],[east,north],[east,south],[west,south]]);
    outline.holes.push(path(ring));
    if (material==='lawn') outline.holes.push(path(PALACE_MOAT.ring));
    layer(outline,y,thick,material,4,piece);
  }
  layer(path(PALACE_MOAT.ring),-.43,.08,'water',32,piece);
  for (const deck of PALACE_MOAT.decks) layer(path(deck.ring),.38,.62,'slab',5.8,piece);
  layer(path(ring),-.43,.08,'water',32,piece);
  const edges=riverEdges(0);
  for(const [start,end] of [[-448.5,edges[0]],[edges[1],430.5]]){
    box('slab',0,.28,(start+end)/2,10,.2,end-start);
  }
  for(const side of ['north','south']){
    for(let i=1;i<RIVER_BANKS.length;i++){
      const a=RIVER_BANKS[i-1],b=RIVER_BANKS[i],dx=b.x-a.x,dz=b[side]-a[side],length=Math.hypot(dx,dz);
      const x=(a.x+b.x)/2,z=(a[side]+b[side])/2,angle=-Math.atan2(dz,dx);
      box('stone',x,-.33,z,length+.05,1.25,.4,angle);
      box('slab',x,.31,z,length+.07,.18,.52,angle);
    }
  }
  for(const b of JINSHUI_BRIDGES)buildArch(b,box,piece);
}

function buildArch(b,box,piece) {
  const half=b.length/2, opening=Math.min(half*.65,6.7);
  const section=new T.Shape();
  section.moveTo(-half,-.85);
  for(let i=0;i<=24;i++){
    const dz=-half+2*half*i/24;
    section.lineTo(dz,profile(b,dz));
  }
  section.lineTo(half,-.85);section.lineTo(opening,-.85);
  for(let i=0;i<=24;i++){
    const t=Math.PI*i/24;
    section.lineTo(opening*Math.cos(t),-.78+(b.crest+.7)*Math.sin(t));
  }
  section.closePath();
  const deck=new T.ExtrudeGeometry(section,{depth:b.width,bevelEnabled:false});
  deck.rotateY(-Math.PI/2);tileBox(deck,4);
  piece('slab',deck,b.x+b.width/2,0,b.z);
  for(const side of [-1,1]){
    const x=b.x+side*(b.width/2-.18);
    let prior;
    for(let i=0;i<=8;i++){
      const dz=-half+2*half*i/8,y=profile(b,dz),z=b.z+dz;
      box('marble',x,y+.62,z,.42,1.24,.42);
      const head=new T.SphereGeometry(.29,8,5).scale(1,1.38,1);
      piece('marble',head,x,y+1.39,z);
      if(prior){
        const rise=y-prior.y,run=z-prior.z,angle=-Math.atan2(rise,run);
        const span=Math.hypot(rise,run);
        for(const [height,thick] of [[.3,.19],[.92,.15]]){
          const rail=new T.BoxGeometry(.26,thick,span).rotateX(angle);
          piece('marble',rail,x,(y+prior.y)/2+height,(z+prior.z)/2);
        }
        box('marble',x,(y+prior.y)/2+.58,(z+prior.z)/2,.18,.63,.22);
      }
      prior={y,z};
    }
  }
}
