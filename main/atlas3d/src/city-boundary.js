import * as T from 'three';
import { createCurvedRoofGeometry } from './roof';
import { palaceRoof } from './hall-roof';
import { addCornice } from './eaves';
import { inscriptionUV, tileBox } from './surfaces';
import { addGarden, addGardenObstacles } from './imperial-garden';
export { GARDEN_PAVILIONS, gardenFloorHeight } from './imperial-garden';

const quarterTurn = Math.PI / 2;
const opening = (x, width, height) => ({ x, width, height });
const threePassages = [opening(-10.1,4.4,5.6),opening(0,6.2,6.7),opening(10.1,4.4,5.6)];

// Width runs along the face, depth through its passages. Positions are in the
// atlas grid (+X east, +Z south). The side-gate ordinates follow the registered OSM plan.
export const OUTER_GATES = {
  wumen: { name:'午门', x:0, z:418, width:170, depth:38, height:12.6, rotation:0,
    openings:[opening(-75.5,5.4,6.5),opening(-16.6,6.4,7.5),opening(0,8.8,8.9),opening(16.6,6.4,7.5),opening(75.5,5.4,6.5)] },
  shenwumen: { name:'神武门', x:0, z:-452, width:66, depth:28, height:11.8, rotation:Math.PI,
    openings:[opening(-12,4.9,6.4),opening(0,7.4,7.7),opening(12,4.9,6.4)] },
  donghuamen: { name:'东华门', x:348, z:321.06, width:53, depth:25, height:10.6, rotation:quarterTurn, openings:threePassages },
  xihuamen: { name:'西华门', x:-348, z:324.02, width:53, depth:25, height:10.6, rotation:-quarterTurn, openings:threePassages }
};
export const WUMEN_WINGS = [-1,1].map(side=>({
  x:side*75.5, z:457, width:19, depth:40, deck:12.6, pavilionZ:[416.2,468.8]
}));
export const CORNER_TOWERS = [-348,348].flatMap(x=>[-452,448].map(z=>({x,z,width:24,depth:24,height:27.5})));
function horizontal(z,a,b,outer) { return {x:(a+b)/2,z,width:b-a,depth:8.4,height:10.4,outer}; }
function vertical(x,a,b,outer) { return {x,z:(a+b)/2,width:8.4,depth:b-a,height:10.4,outer}; }
export const OUTER_WALLS = [
  horizontal(448,-348,-85,1),horizontal(448,85,348,1),
  horizontal(-452,-348,-33,-1),horizontal(-452,33,348,-1),
  ...[OUTER_GATES.donghuamen,OUTER_GATES.xihuamen].flatMap(g=>[
    vertical(g.x,-452,g.z-g.width/2,Math.sign(g.x)),vertical(g.x,g.z+g.width/2,448,Math.sign(g.x))
  ])
];
// Plant the outer banks in small, varied groups, leaving all four gate approaches open.
const bankTrees=[];
for(const side of [-1,1]){
  const gate=side>0?OUTER_GATES.donghuamen:OUTER_GATES.xihuamen;
  for(let i=0;i<43;i++){
    const z=-424+i*19.8+Math.sin(i*1.74)*2.5;
    if(Math.abs(z-gate.z)<gate.width/2+9 || (i+side+5)%8===0)continue;
    bankTrees.push([side*(365+Math.sin(i*.91)*1.8),z,6.4+2.6*Math.abs(Math.sin(i*1.33))]);
  }
  for(let i=0;i<15;i++)bankTrees.push([side*(45+i*19.4),-471+Math.sin(i)*1.45,6.4+1.9*Math.sin(i*.71)]);
}
export const INNER_WALLS = [-1,1].flatMap(s=>[
  {x:s*41,z:-164,width:38,depth:5.5,height:7.6},
  {x:s*53.5,z:-378,width:85,depth:4.6,height:6.7}
]);

function gateFrame(g) {
  const c=Math.cos(g.rotation),s=Math.sin(g.rotation);
  return (x,z)=>[g.x+c*x+s*z,g.z-s*x+c*z];
}
function pierSpans(width,openings) {
  let end=-width/2;
  const spans=[];
  for(const o of openings){spans.push([end,o.x-o.width/2]);end=o.x+o.width/2;}
  spans.push([end,width/2]);
  return spans;
}

// The two lateral tunnels have their north mouths in the main wall, and turn
// into the inward faces of the south wings. The piers around the bend are shared
// by both the ground collision map and the masonry drawing.
function wingPiers(wing) {
  const side=Math.sign(wing.x);
  const block=(a,b,z0,z1)=>({x:side*(a+b)/2,z:(z0+z1)/2,width:b-a,depth:z1-z0});
  return [
    block(78.2,85,437,477),block(66,72.8,437,441),
    block(66,78.2,447,477)
  ];
}
export function addBoundaryObstacles(obstacle) {
  for(const w of [...OUTER_WALLS,...INNER_WALLS])obstacle(w.x,w.z,w.width,w.depth);
  for(const g of Object.values(OUTER_GATES)) {
    const world=gateFrame(g);
    for(const [a,b] of pierSpans(g.width,g.openings)) {
      const [x,z]=world((a+b)/2,0);obstacle(x,z,b-a,g.depth,g.rotation);
    }
  }
  for(const w of WUMEN_WINGS)for(const p of wingPiers(w))obstacle(p.x,p.z,p.width,p.depth);
  for(const t of CORNER_TOWERS)obstacle(t.x,t.z,t.width,t.depth);
  for(const [x,z,size] of bankTrees)obstacle(x,z,size*.13,size*.13);
  addGardenObstacles(obstacle);
}

// Draw a semicircular tunnel crown or a projecting ring of dressed voussoirs.
function archCrown(radius,spring,top,depth) {
  const path=new T.Shape();
  path.moveTo(-radius,spring);path.absarc(0,spring,radius,Math.PI,0,true);
  path.lineTo(radius,top);path.lineTo(-radius,top);path.closePath();
  const geometry=new T.ExtrudeGeometry(path,{depth,curveSegments:10,bevelEnabled:false});
  geometry.translate(0,0,-depth/2);tileBox(geometry,4);
  return geometry;
}
function archRing(radius,thickness,depth) {
  const shape=new T.Shape();
  shape.moveTo(radius,0);
  shape.absarc(0,0,radius,0,Math.PI,false);
  shape.lineTo(-radius-thickness,0);
  shape.absarc(0,0,radius+thickness,Math.PI,0,true);
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth,curveSegments:12,bevelEnabled:false}).translate(0,0,-depth/2);
}
function cylindricalVault(radius,depth) {
  const vertices=[],indices=[];
  for(let i=0;i<=20;i++){
    const theta=i*Math.PI/20;
    const x=radius*Math.cos(theta),y=radius*Math.sin(theta);
    vertices.push(x,y,-depth/2,x,y,depth/2);
    if(i){const n=i*2;indices.push(n-2,n-1,n+1,n-2,n+1,n);}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
  return g;
}
function parapet(length) {
  const count=Math.ceil(length/2.75),pitch=length/count;
  const p=new T.Shape();
  p.moveTo(-length/2,0);p.lineTo(length/2,0);p.lineTo(length/2,.43);
  for(let i=count-1;i>=0;i--){
    const x=-length/2+i*pitch;
    p.lineTo(x+pitch*.79,.43);p.lineTo(x+pitch*.79,1.24);
    p.lineTo(x+pitch*.21,1.24);p.lineTo(x+pitch*.21,.43);
  }
  p.lineTo(-length/2,.43);p.closePath();
  return new T.ExtrudeGeometry(p,{depth:.62,bevelEnabled:false}).translate(0,0,-.31);
}

export function addCityBoundary(api) {
  const {box,piece}=api;
  function frame(x,z,angle=0) {
    const world=gateFrame({x,z,rotation:angle});
    function block(m,dx,y,dz,w,h,d,r=0) {
      const [px,pz]=world(dx,dz);box(m,px,y,pz,w,h,d,angle+r);
    }
    function place(m,geometry,dx,y,dz,r=0) {
      const [px,pz]=world(dx,dz);piece(m,geometry,px,y,pz,angle+r);
    }
    function panel(m,dx,y,dz,w,h,rotation,repeat=1) {
      const g=new T.PlaneGeometry(w,h);
      const uv=g.getAttribute('uv');
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*repeat,uv.getY(i));
      place(m,g,dx,y,dz,rotation);
    }
    return {block,place,panel};
  }

  // Wrap the timber body in bays instead of stretching one painted door image
  // across the elevation. The open column row casts its own shadow on the facade.
  function timber(f,w,d,y,h,bays) {
    const {block,place,panel}=f;
    block('column',0,y+h*.48,0,w*.88,h*.96,d*.73);
    const bay=w*.94/bays;
    for(const face of [-1,1]){
      for(let i=0;i<bays;i++) {
        panel('lattice',(i-(bays-1)/2)*bay,y+h*.46,face*(d*.365+.035),bay*.94,h*.78,face===1?0:Math.PI);
      }
      for(let i=0;i<=bays;i++) {
        const x=(i-bays/2)*bay, z=face*d*.47, radius=Math.max(.20,Math.min(.43,bay*.064));
        place('marble',new T.CylinderGeometry(radius*1.36,radius*1.62,.30,10),x,y+.15,z);
        place('column',new T.CylinderGeometry(radius*.90,radius,h-.30,10),x,y+(h+.30)/2,z);
      }
      panel('beam',0,y+h-.32,face*(d*.49+.04),w,.60,face===1?0:Math.PI,Math.max(2,bays/2));
      panel('brackets',0,y+h+.13,face*(d*.51+.03),w+.32,.45,face===1?0:Math.PI,bays);
      panel('lattice',face*(w*.44+.035),y+h*.46,0,d*.65,h*.78,face*quarterTurn,3);
    }
    block('beamWood',0,y+h-.25,0,w,.5,d*.98);
  }
  function shell(f,w,d,y,rise,kind='hip',rot=0,neck) {
    palaceRoof({width:w,depth:d,rise,shape:kind,neck},(m,g)=>f.place(m,g,0,y,0,rot));
  }
  // The upper end of a hip-and-gable roof is a vertical timber gable. Clipping
  // the sloping end at its waist keeps the triangular end visible on all four arms.
  function gableRoof(f,w,d,y,rise,rotation) {
    const a=w/2,b=d/2,waist=.46, ridge=Math.max(w*.22,a-b), gable=ridge+(a-ridge)*waist;
    const level=t=>rise*(1-t)*(.49+.51*(1-t));
    function point(face,t,s) {
      const ex=Math.max(gable,ridge+(a-ridge)*t),ez=b*t;
      const dir=2*s-1;
      const x=[dir*ex,ex,-dir*ex,-ex][face],z=[-ez,dir*ez,ez,-dir*ez][face];
      const lift=.49*Math.pow(Math.abs(x/a*z/b),4)*t*t;
      return new T.Vector3(x,level(t)+lift,z);
    }
    function emitFace(material,rows,columns,at) {
      const pos=[],uv=[],indices=[];
      for(let i=0;i<=rows;i++)for(let k=0;k<=columns;k++){
        const p=at(i/rows,k/columns); pos.push(p.x,p.y,p.z);uv.push((p.x+p.z)/3.2,(Math.abs(p.z)+p.y)/3.2);
        if(i && k){const ix=i*(columns+1)+k;indices.push(ix-columns-2,ix-columns-1,ix,ix-columns-2,ix,ix-1);}
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
      f.place(material,g,0,y,0,rotation);
    }
    function trim(points,r,material) {
      f.place(material,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length-1,r,5,false),0,y,0,rotation);
    }
    for(let face=0;face<4;face++){
      const start=face%2?waist:0;
      emitFace('tile',8,12,(v,u)=>point(face,start+(1-start)*v,u));
      emitFace('soffit',1,12,(v,u)=>{const p=point(face,1,u);p.y-=v*.22;p.x*=1-v*.085;p.z*=1-v*.085;return p;});
      const hip=Array.from({length:8},(_,i)=>point(face,waist+(1-waist)*i/7,0).add(new T.Vector3(0,.075,0)));
      trim(hip,.12,'goldTrim');
    }
    for(const side of [-1,1]){
      const rakes=[];
      for(let i=-7;i<=7;i++){
        const z=i/7*b*waist;rakes.push(new T.Vector3(side*gable,level(Math.abs(z)/b)+.10,z));
      }
      emitFace('column',1,14,(v,u)=>{
        const z=(u*2-1)*b*waist,h=level(Math.abs(z)/b);
        return new T.Vector3(side*(gable-.04),h+v*(level(waist)-h),z);
      });
      trim(rakes,.13,'bright');
    }
    f.place('bright',new T.BoxGeometry(gable*2+.22,.22,.30),0,y+rise+.10,0,rotation);
  }
  function simpleRoof(f,w,d,y,rise,kind,rotation=0) {
    // A lighter curved surface for repeated corner arms and wing pavilions.
    if(kind==='xieshan'){gableRoof(f,w,d,y,rise,rotation);return;}
    const data=createCurvedRoofGeometry({width:w,depth:d,rise,shape:kind,segmentsX:16,segmentsZ:12,upturn:Math.min(.65,d*.055)});
    f.place('tile',data.geometry,0,y,0,rotation);
    addCornice(data,(m,g)=>f.place(m,g,0,y,0,rotation));
    const ridge=kind==='gable' ? w/2 : data.ridgeHalf;
    if(ridge>.15)f.place('bright',new T.BoxGeometry(ridge*2,.26,.31),0,y+rise+.07,0,rotation);
    if(kind==='gable')return;
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const path=[];
      for(let k=0;k<=8;k++){
        const t=k/8,x=sx*(data.halfWidth+(ridge-data.halfWidth)*t),z=sz*data.halfDepth*(1-t);
        path.push(new T.Vector3(x,data.heightAt(x,z)+.10,z));
      }
      f.place('goldTrim',new T.TubeGeometry(new T.CatmullRomCurve3(path),8,.13,5,false),0,y,0,rotation);
    }
  }
  function tower(f,w,d,deck,bays,large) {
    const ground=deck+.55,lowerH=large?6.8:4.6;
    f.block('marble',0,deck+.28,0,w+2.2,.56,d+2.1);
    timber(f,w,d,ground,lowerH,bays);
    const lowerY=ground+lowerH+.35, upperY=lowerY+(large?5.15:3.85);
    const neck=[w*.81,d*.72];
    shell(f,w+6.0,d+5.4,lowerY,2.8,'hip',0,neck);
    timber(f,neck[0],neck[1],lowerY+1.65,upperY-lowerY-1.65,bays);
    shell(f,w+1.3,d+.75,upperY,large?7:5.0);
  }
  function ringAt(f,o,z) {
    const r=o.width/2, spring=o.height-r;
    f.place('stone',archRing(r,.38,.27),o.x,spring,z);
    for(const s of [-1,1])f.block('stone',o.x+s*(r+.19),spring/2,z,.38,spring,.27);
  }
  function gatehouse(g) {
    const f=frame(g.x,g.z,g.rotation);
    for(const [a,b] of pierSpans(g.width,g.openings)) {
      f.block('plaster',(a+b)/2,g.height/2,0,b-a,g.height,g.depth);
      f.block('stone',(a+b)/2,.51,0,b-a,1.02,g.depth+.45);
    }
    for(const o of g.openings){
      const r=o.width/2,spring=o.height-r;
      f.place('plaster',archCrown(r,spring,g.height,g.depth),o.x,0,0);
      f.place('pitch',cylindricalVault(r-.025,g.depth-.35),o.x,spring,0);
      f.block('slab',o.x,.27,0,o.width-.10,.19,g.depth+.64);
      for(const s of [-1,1]){
        f.block('pitch',o.x+s*(r-.025),spring/2,0,.065,spring,g.depth-.35);
        ringAt(f,o,s*(g.depth/2+.07));
      }
    }
    f.block('slab',0,g.height+.12,0,g.width+.55,.30,g.depth+.62);
    for(const side of [-1,1]){
      f.block('stone',0,g.height+.67,side*(g.depth/2-.24),g.width,.99,.53);
      f.block('marble',0,g.height+1.17,side*(g.depth/2-.24),g.width+.20,.12,.69);
      // Raised coping and regular balusters make the skyline of the gallery over the arches legible.
      const n=Math.floor(g.width/3.1);
      for(let i=0;i<=n;i++)f.block('marble',g.width*(i/n-.5),g.height+1.15,side*(g.depth/2-.24),.37,.77,.46);
    }
    const south=g===OUTER_GATES.wumen, north=g===OUTER_GATES.shenwumen;
    tower(f,south?60.1:north?34.5:31,south?25:north?17:14,g.height+.27,south?9:5,south);
    const sign=new T.PlaneGeometry(south?1.6:1.4,south?2.48:2.20);inscriptionUV(sign,g.name);
    f.place('inscription',sign,0,g.height+(south?11.6:9.05),(south?25:north?17:14)*.72*.365+.08);
  }

  for(const w of OUTER_WALLS) {
    const horizontal=w.width>w.depth;
    const length=horizontal?w.width:w.depth,rot=horizontal?0:quarterTurn;
    const f=frame(w.x,w.z,rot), sign=w.outer;
    f.block('stone',0,.56,0,length,1.12,8.60);
    const g=new T.BoxGeometry(length,w.height-1.12,8.4);
    const pos=g.getAttribute('position');
    for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setZ(i,pos.getZ(i)*.81);
    g.computeVertexNormals();tileBox(g,5);
    f.place('plaster',g,0,(w.height+1.12)/2,0);
    f.block('slab',0,w.height-.07,0,length,.18,7.04);
    f.place('stone',parapet(length),0,w.height,sign*3.09);
    f.block('stone',0,w.height+.35,-sign*3.08,length,.70,.52);
  }
  for(const w of INNER_WALLS){
    box('plaster',w.x,w.height/2,w.z,w.width,w.height,w.depth);
    box('tile',w.x,w.height+.10,w.z,w.width+.3,.22,w.depth+.48);
  }
  for(const g of Object.values(OUTER_GATES))gatehouse(g);
  for(const wing of WUMEN_WINGS){
    const inward=wing.x>0?-1:1;
    // The three-bay bell/drum halls flank the central tower across the back
    // of the U. The long thirteen-bay galleries run forward from their ends.
    const bellHall=frame(Math.sign(wing.x)*49.5,wing.pavilionZ[0]);
    timber(bellHall,22.0,9.8,wing.deck+.34,4.05,3);
    simpleRoof(bellHall,25.8,12.9,wing.deck+4.62,3.55,'xieshan');
    for(const p of wingPiers(wing)){
      box('plaster',p.x,wing.deck/2,p.z,p.width,wing.deck,p.depth);
      box('stone',p.x,.50,p.z,p.width+.13,.99,p.depth+.14);
    }
    // Continue the two north flank tunnels under their respective wings,
    // then open the arch on the inside face, facing into the U-shaped court.
    box('plaster',wing.x,(wing.deck+6.45)/2,442,5.40,wing.deck-6.45,10);
    const front=frame(wing.x+inward*6.1,444,quarterTurn*inward);
    front.place('plaster',archCrown(3,3.45,wing.deck,6.8),0,0,0);
    ringAt(front,opening(0,6,6.45),3.48);
    box('slab',wing.x,wing.deck+.13,wing.z,wing.width+.3,.3,wing.depth+.60);
    const length=wing.pavilionZ[1]-wing.pavilionZ[0], z=(wing.pavilionZ[0]+wing.pavilionZ[1])/2;
    const lane=frame(wing.x,z,quarterTurn);
    timber(lane,length,7.5,wing.deck+.36,3.30,13);
    simpleRoof(lane,length+2.4,11.4,wing.deck+4.0,2.4,'gable');
    for(const pz of wing.pavilionZ) {
      const f=frame(wing.x,pz);
      timber(f,12.4,12.4,wing.deck+.3,4.55,3);
      simpleRoof(f,16.3,16.3,wing.deck+5.2,3.5,'pyramid');
      timber(f,8.2,8.2,wing.deck+6.05,2.05,3);
      simpleRoof(f,11.4,11.4,wing.deck+8.35,4.55,'pyramid');
      f.place('bright',new T.SphereGeometry(.39,10,6),0,wing.deck+13.18,0);
    }
  }
  for(const t of CORNER_TOWERS) {
    const f=frame(t.x,t.z);
    f.block('stone',0,.67,0,t.width+1.0,1.34,t.depth+1.0);
    f.block('plaster',0,5.52,0,t.width,10.9,t.depth);
    f.block('slab',0,11.07,0,t.width+.85,.33,t.depth+.85);
    timber(f,18.8,14,11.25,4.08,5);
    // The four gabled arms and crossing ridges distinguish the corner towers
    // from the square, pyramidal pavilions of the Meridian Gate.
    for(const [w,d,y,rise] of [[29,14,15.6,3.4],[22.2,11.5,19.35,2.9],[15.1,8.5,22.8,3.1]]) {
      if(y>16)timber(f,w*.63,d*.96,y-2.65,2.54,3);
      simpleRoof(f,w,d,y,rise,'xieshan');
      simpleRoof(f,w,d,y+.08,rise,'xieshan',quarterTurn);
    }
    const profile=[[0,0],[.54,0],[.58,.16],[.29,.29],[.41,.52],[.38,.77],[.16,1.0],[.19,1.15],[.06,1.44],[0,1.55]];
    f.place('bright',new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),12),0,25.96,0);
  }
  if(api.tree)for(const [x,z,size] of bankTrees)api.tree(x,z,size);
  addGarden(api);
}
