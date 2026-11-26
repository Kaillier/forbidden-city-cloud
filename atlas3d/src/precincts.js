// Source identifiers, projection and permissions are retained in the distributable database.
import * as T from 'three';
import data from './precincts.json';

export const precinctFootprints = data.buildings.filter(b=>!b.representedBy);
export const precinctPaths = data.paths;
export const precinctSurfaces = data.surfaces;
export const taiheGateLinks = data.taiheGateLinks;
const sideGates = precinctFootprints.filter(b=>b.sideGate);

function centre(ring) {
  const sum = ring.reduce((p, v) => [p[0] + v[0], p[1] + v[1]], [0, 0]);
  return [sum[0] / ring.length, sum[1] / ring.length];
}

export const precinctLandmarks = data.buildings
  .filter(b => b.name && data.landmarks[b.name] === b.id)
  .map(b => {
    const [x, z] = centre(b.ring);
    return { id:b.id, name:b.name, zone:b.zone, x, z };
  });

function lineDistanceSquared(x, z, a, b) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz || 1)));
  return (x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2;
}

function contains(ring,x,z,radius) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=ring[j],b=ring[i];
    if(radius && lineDistanceSquared(x,z,a,b)<radius*radius)return true;
    if((a[1]>z)!==(b[1]>z) && x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}

function toWorld(x,z,part) {
  const c=Math.cos(part[4]),s=Math.sin(part[4]);
  return [part[0]+x*c-z*s,part[1]+x*s+z*c];
}

export function precinctFloorHeight(x,z) {
  for(const b of sideGates){
    const [cx,cz]=b.parts[0], gate=b.sideGate;
    if(Math.abs(x-cx)>16 || Math.abs(z-cz)>30)continue;
    if(contains(gate.deckRing,x,z,.004))return gate.deck;
    for(const step of gate.treads)if(contains(step.ring,x,z,.004))return step.top;
  }
  return 0;
}
function rectRing(part,x0,x1,z0,z1) {
  return [toWorld(x0,z0,part),toWorld(x1,z0,part),toWorld(x1,z1,part),toWorld(x0,z1,part)];
}
function linkedPiers(link) {
  const part=[link.x,link.z,link.width,link.depth,0], half=link.width/2, front=link.depth*.40;
  const rings=[rectRing(part,-half,half,-front-.3,-front+.3)];
  const bays=Math.max(2,Math.round(link.width/3.8));
  for(let i=0;i<=bays;i++){
    const x=-half+.25+(link.width-.50)*i/bays;
    rings.push(rectRing(part,x-.22,x+.22,front-.22,front+.22));
  }
  return rings;
}

// A gate's red piers leave an actual opening. The geometry and collision test
// use the same pair of rings; bent/stepped walls keep their mapped footprints.
function gatePiers(b) {
  const parts=b.parts;
  if(b.sideGate){
    const g=b.sideGate,p=parts[0], end=g.coreWidth/2, pass=g.opening/2;
    return [rectRing(p,-end,-pass,g.rear,g.front),rectRing(p,pass,end,g.rear,g.front)];
  }
  if(!parts.length)return [];
  const part=parts.reduce((a,p)=>a[2]*a[3]>p[2]*p[3]?a:p);
  const end=part[2]*.43, depth=part[3]*.37;
  const halfOpening=Math.min(3.3,end*.58);
  return [-1,1].map(side => [
    toWorld(side*halfOpening,-depth,part),toWorld(side*end,-depth,part),
    toWorld(side*end,depth,part),toWorld(side*halfOpening,depth,part)
  ]);
}

const cellSize=32, obstacles=new Map();
function indexObstacle(ring) {
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  for(let ix=Math.floor((Math.min(...xs)-1)/cellSize);ix<=Math.floor((Math.max(...xs)+1)/cellSize);ix++){
    for(let iz=Math.floor((Math.min(...zs)-1)/cellSize);iz<=Math.floor((Math.max(...zs)+1)/cellSize);iz++){
      const key=ix+','+iz;
      if(!obstacles.has(key))obstacles.set(key,[]);
      obstacles.get(key).push(ring);
    }
  }
}
for(const b of precinctFootprints){
  if(b.kind==='gate')gatePiers(b).forEach(indexObstacle);
  else (b.wallRings || [b.ring]).forEach(indexObstacle);
  if(b.sideGate){
    for(const x of b.sideGate.columns)for(const z of b.sideGate.columnDepth)
      indexObstacle(rectRing(b.parts[0],x-.28,x+.28,z-.28,z+.28));
  }
}
for(const link of taiheGateLinks)linkedPiers(link).forEach(indexObstacle);

export function precinctBlocked(x,z,radius=.52) {
  const nearby=obstacles.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize));
  return nearby?.some(ring=>contains(ring,x,z,radius)) || false;
}

function triangulate(ring,holes=[]) {
  const vectorRing = points => points.map(([x,z])=>new T.Vector2(x,z));
  const vertices=ring.concat(...holes);
  return T.ShapeUtils.triangulateShape(vectorRing(ring),holes.map(vectorRing)).map(face=>face.map(i=>vertices[i]));
}

const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);

// Clip a mapped footprint triangle against one planar roof facet. Concave
// wings and open recesses stay open, even when several roofs share a building.
function clip(triangle,edges) {
  let polygon=triangle;
  const sign=Math.sign(cross(edges[0],edges[1],edges[2]));
  if(!sign)return [];
  for(let i=0;i<3 && polygon.length;i++){
    const a=edges[i],b=edges[(i+1)%3], next=[];
    let prev=polygon.at(-1), dp=sign*cross(a,b,prev);
    for(const point of polygon){
      const d=sign*cross(a,b,point);
      if((dp < -1e-6)!==(d < -1e-6)){
        const t=dp/(dp-d);
        next.push([prev[0]+(point[0]-prev[0])*t,prev[1]+(point[1]-prev[1])*t]);
      }
      if(d>=-1e-6)next.push(point);
      prev=point;dp=d;
    }
    polygon=next;
  }
  return polygon;
}

export function addPrecincts({piece,box,tree}) {
  const batches=new Map();
  function triangle(material,a,b,c,uvScale=3.4,tone=1) {
    if(!batches.has(material))batches.set(material,{points:[],uv:[],tones:[]});
    const batch=batches.get(material);
    const normalX=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]);
    const normalY=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    const normalZ=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    const vertical=Math.abs(normalY)<Math.max(Math.abs(normalX),Math.abs(normalZ))*.45;
    for(const [x,y,z] of [a,b,c]){
      batch.points.push(x,y,z);
      batch.uv.push((vertical && Math.abs(normalX)>Math.abs(normalZ)?z:x)/uvScale,(vertical?y:z)/uvScale);
      if(material==='minorRoof')batch.tones.push(tone,tone,tone);
    }
  }
  function top(material,a,b,c,scale,tone) {
    const area=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
    if(Math.abs(area)<1e-6)return;
    triangle(material,a,area<0?b:c,area<0?c:b,scale,tone);
  }
  function flatPolygon(material,ring,y,holes=[]) {
    for(const face of triangulate(ring,holes)){
      const [a,b,c]=face.map(([x,z])=>[x,y,z]);
      top(material,a,b,c,5.2);
    }
  }
  function walls(material,ring,low,high){
    const clockwise=ring.reduce((sum,a,i)=>{const b=ring[(i+1)%ring.length];return sum+a[0]*b[1]-a[1]*b[0];},0)<0;
    for(let i=0;i<ring.length;i++){
      let a=ring[i],b=ring[(i+1)%ring.length];if(clockwise)[a,b]=[b,a];
      const al=[a[0],low,a[1]],bl=[b[0],low,b[1]],ah=[a[0],high,a[1]],bh=[b[0],high,b[1]];
      triangle(material,al,ah,bh);triangle(material,al,bh,bl);
    }
  }

  function facade(b,ring) {
    const facing=typeof b.front==='number' ? [Math.sin(b.front),Math.cos(b.front)] :
      ({south:[0,1],north:[0,-1],west:[-1,0],east:[1,0]}[b.front] || [0,1]);
    const orientation=Math.sign(ring.reduce((sum,p,i)=>{
      const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-q[0]*p[1];
    },0));
    const frontLine=Math.max(...ring.map(p=>p[0]*facing[0]+p[1]*facing[1]));
    let chosen,length=0;
    for(let i=0;i<ring.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length],dx=c[0]-a[0],dz=c[1]-a[1],span=Math.hypot(dx,dz);
      const nx=orientation*dz/span,nz=-orientation*dx/span;
      if(nx*facing[0]+nz*facing[1]<.74 || span<Math.max(5,length))continue;
      if(frontLine-((a[0]+c[0])*facing[0]+(a[1]+c[1])*facing[1])*.5>2.2)continue;
      chosen={a,dx,dz,nx,nz};length=span;
    }
    if(!chosen)return;
    const {a,dx,dz,nx,nz}=chosen;
    const point=(t,y)=>[a[0]+dx*t+nx*.14,y,a[1]+dz*t+nz*.14];
    const low=.85,high=b.height-.9,start=.065,end=.935;
    const al=point(start,low),ar=point(end,low),bh=point(end,high),bl=point(start,high);
    triangle('lattice',al,ar,bh,3.1);triangle('lattice',al,bh,bl,3.1);
    const beam=point(.5,b.height-.63);
    box('beam',...beam,length*.92,.5,.45,-Math.atan2(dz,dx));
    for(let i=0;i<=b.bays;i++){
      const post=point(start+(end-start)*i/b.bays,(high+low)*.5);
      box('column',...post,.46,high-low,.46);
    }
  }

  // Use a continuous frieze on long wall faces without a documented bay count.
  // Its endpoints follow the inset wall; no partitions or openings are inferred.
  function eaveBands(b,ring) {
    const ridge=b.parts.reduce((best,p)=>p[2]*p[3]>best[2]*best[3]?p:best,b.parts[0]);
    if(!ridge || ridge[2]<12 || b.height<3.1)return;
    const rx=Math.cos(ridge[4]),rz=Math.sin(ridge[4]);
    const sign=Math.sign(ring.reduce((sum,a,i)=>{const c=ring[(i+1)%ring.length];return sum+a[0]*c[1]-c[0]*a[1];},0));
    for(let i=0;i<ring.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length],dx=c[0]-a[0],dz=c[1]-a[1],span=Math.hypot(dx,dz);
      if(span<12 || Math.abs(dx*rx+dz*rz)<span*.9)continue;
      const nx=sign*dz/span*.055,nz=-sign*dx/span*.055,y=b.height-.54;
      const start=[a[0]+dx*.035+nx,y,a[1]+dz*.035+nz],end=[c[0]-dx*.035+nx,y,c[1]-dz*.035+nz];
      const al=[start[0],y-.36,start[2]],ar=[end[0],y-.36,end[2]];
      triangle(b.gold?'beam':'beamWood',al,ar,end,3.5);
      triangle(b.gold?'beam':'beamWood',al,end,start,3.5);
    }
  }

  function roofSection(building,part,footTriangles,base,rise,shrink=1) {
    const [cx,cz,w,d,angle]=part,c=Math.cos(angle),s=Math.sin(angle);
    const u=w*shrink*.5,v=d*shrink*.5;
    const ridge=building.roof==='pyramid' ? 0 : building.roof==='gable' ? u :
      building.roof==='xieshan' ? Math.max(u*.48,u-v*.48) : Math.max(u*.06,u-v*.83);
    const shade=building.gold?'ochre':'minorRoof', tone=.86+(building.id%5)*.042;
    const local=([x,z])=>[(x-cx)*c+(z-cz)*s,-(x-cx)*s+(z-cz)*c];
    const localTriangles=footTriangles.map(t=>t.map(local));
    const world=([x,z],h)=>[cx+x*c-z*s,h,cz+x*s+z*c];
    // A shallower lower slope that steepens toward the ridge reads at exhibition scale.
    const cornerLift=Math.min(.57,Math.min(w,d)*.034);
    const end=[[-u,-v,base+cornerLift],[u,-v,base+cornerLift],[u,v,base+cornerLift],[-u,v,base+cornerLift]];
    const upper=[[-ridge,0,base+rise],[ridge,0,base+rise],[ridge,0,base+rise],[-ridge,0,base+rise]];
    const shoulder=end.map((p,i)=>[p[0]*.54+upper[i][0]*.46,p[1]*.54,base+rise*.32]);
    function facet(a,b,c1) {
      const area=cross(a,b,c1);
      if(Math.abs(area)<.0001)return;
      const heightAt=p=>a[2]+cross(a,p,c1)/area*(b[2]-a[2])+cross(a,b,p)/area*(c1[2]-a[2]);
      for(const footprint of localTriangles) {
        const polygon=clip(footprint,[a,b,c1]);
        if(polygon.length<3)continue;
        const first=world(polygon[0],heightAt(polygon[0]));
        for(let k=1;k+1<polygon.length;k++)top(shade,first,world(polygon[k],heightAt(polygon[k])),world(polygon[k+1],heightAt(polygon[k+1])),3.2,tone);
      }
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      for(const [lower,higher] of [[end,shoulder],[shoulder,upper]]){
        facet(lower[i],lower[j],higher[j]);facet(lower[i],higher[j],higher[i]);
      }
      if(building.roof==='gable' && (i===1 || i===3)){
        const e1=world(end[i],base), e2=world(end[j],base), peak=world(upper[i],base+rise-.05);
        // Only close genuine gable ends, leaving clipped recesses and inner junctions open.
        const mid=world([(end[i][0]+end[j][0])*.499,(end[i][1]+end[j][1])*.499],base);
        if(contains(building.ring,mid[0],mid[2],.09))triangle('red',e1,e2,peak);
      }
    }
    if(ridge<.6)return;
    // Intersect the ridge segment with the actual plan before capping it.
    const ring=building.ring.map(local),cuts=[-ridge,ridge];
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      if((a[1]>0)===(b[1]>0))continue;
      const x=a[0]+(b[0]-a[0])*a[1]/(a[1]-b[1]);
      if(x>-ridge && x<ridge)cuts.push(x);
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const length=cuts[i]-cuts[i-1],mid=world([(cuts[i]+cuts[i-1])/2,0],0);
      if(length<.8 || !contains(building.ring,mid[0],mid[2],0))continue;
      box(building.gold?'bright':'minorRidge',mid[0],base+rise+.12,mid[2],length,.28,.38,-angle);
    }
  }

  for(const surface of precinctSurfaces){
    const material={court:'court',garden:'lawn',water:'water'}[surface.kind];
    flatPolygon(material,surface.ring,{court:.232,garden:.241,water:.255}[surface.kind],surface.holes);
  }
  for(const {points,width,bridge} of precinctPaths){
    const y=bridge ? .55 : .266;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      if(!len)continue;
      const nx=-dz/len*width*.5,nz=dx/len*width*.5;
      const al=[a[0]+nx,y,a[1]+nz],ar=[a[0]-nx,y,a[1]-nz],bl=[b[0]+nx,y,b[1]+nz],br=[b[0]-nx,y,b[1]-nz];
      top('slab',al,bl,br,5);top('slab',al,br,ar,5);
    }
  }
  function renderCourtLink(link) {
    const {x,z,width:w,depth:d,eave:h}=link;
    const [rear,...posts]=linkedPiers(link);
    walls('plaster',rear,.30,h);flatPolygon('plaster',rear,h);
    for(const post of posts){walls('column',post,.32,h);flatPolygon('column',post,h);}
    box('beam',x,h-.18,z+d*.40,w,.45,.52);
    const y=h+.18,ridge=h+1.52,half=w/2;
    for(const sign of [-1,1]){
      const edge=z+sign*(d/2+.55);
      top('ochre',[x-half,y,edge],[x+half,y,edge],[x+half,ridge,z],3.2);
      top('ochre',[x-half,y,edge],[x+half,ridge,z],[x-half,ridge,z],3.2);
    }
    box('bright',x,ridge+.04,z,w,.20,.30);
  }
  for(const link of taiheGateLinks)renderCourtLink(link);

  function renderSideGate(b){
    const g=b.sideGate, part=b.parts[0],angle=part[4];
    walls('stone',g.deckRing,.29,g.deck);flatPolygon('slab',g.deckRing,g.deck);
    for(const tread of g.treads){
      walls('stone',tread.ring,.29,tread.top);
      flatPolygon('slab',tread.ring,tread.top);
    }
    for(const ring of gatePiers(b)){
      walls('red',ring,g.deck,b.height-.35);flatPolygon('red',ring,b.height-.35);
    }
    for(const u of g.columns)for(const v of g.columnDepth){
      const [x,z]=toWorld(u,v,part);
      box('column',x,g.deck+g.columnHeight/2,z,.52,g.columnHeight,.52,-angle);
    }
    const [x,z]=part;
    const doorTop=g.deck+g.doorHeight;
    box('red',x,(b.height+doorTop)/2,z,g.opening+.1,b.height-doorTop,Math.abs(g.front-g.rear),-angle);
    for(const v of g.columnDepth){
      const [px,pz]=toWorld(0,v,part);
      box('beam',px,b.height-.44,pz,g.width+.46,.58,.55,-angle);
      box('brackets',px,b.height-.09,pz,g.width+.50,.22,.75,-angle);
    }
    roofSection(b,part,triangulate(b.ring),b.height,b.rise);
  }
  for(const b of precinctFootprints){
    const base=.29, eave=b.height;
    if(b.sideGate){renderSideGate(b);continue;}
    if(b.kind==='wall'){
      walls('plaster',b.ring,base,eave);walls('stone',b.ring,eave,eave+.22);flatPolygon('stone',b.ring,eave+.22);continue;
    }
    const sides=b.kind==='gate'?gatePiers(b):(b.wallRings || [b.ring]);
    for(const ring of sides){
      walls('stone',ring,base,.69); walls(b.gold?'red':'wood',ring,.69,eave-.32);walls('eave',ring,eave-.32,eave);
      if(b.bays)facade(b,ring);else if(b.wallRings)eaveBands(b,ring);
    }
    if(b.wallRings){
      flatPolygon('soffit',b.ring,eave-.10);
      walls('eave',b.ring,eave-.10,eave+.13);
    }
    if(b.roof==='ruin'){flatPolygon('stone',b.ring,.69);continue;}
    if(b.roof==='flat'){flatPolygon('stone',b.ring,eave);continue;}
    const tris=triangulate(b.ring);
    for(const part of b.parts){
      const rise=Math.min(b.rise,part[3]*.46);
      if(b.double){
        roofSection(b,part,tris,eave*.74,rise*.64);
        roofSection(b,part,tris,eave+rise*.50,rise*.81,.76);
      }else roofSection(b,part,tris,eave,rise);
    }
  }
  for(const [material,batch] of batches){
    if(!batch.points.length)continue;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(batch.points,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2));
    if(batch.tones.length)geometry.setAttribute('color',new T.Float32BufferAttribute(batch.tones,3));
    geometry.computeVertexNormals();
    piece(material,geometry,0,0,0);
  }
  if(tree){
    // A row supplies a mapped alignment but no individual trunk spacing.
    for(const [x,z] of data.trees)tree(x,z,6.5);
    for(const [x,z,height] of data.illustrativeWoodlandCanopy)tree(x,z,height);
    for(const row of data.treeRows){
      let distance=2;
      for(let i=1;i<row.length;i++){
        const a=row[i-1],b=row[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        for(;distance<length;distance+=9){
          const t=distance/length;
          tree(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,6.3);
        }
        distance-=length;
      }
    }
  }
}
