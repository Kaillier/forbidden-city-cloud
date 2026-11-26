import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CENTRAL_HALLS, GATE, GALLERIES, PAVILIONS, REAR_PLATFORMS, SIDE_COURTYARDS, SPECIAL_COURTYARDS, TERRACE, WALLS, WORLD, courtyardMainHall, courtyardSideHall } from './layout';
import { createCurvedRoofGeometry, makeHipRidgeGeometry } from './roof';
import sidePlan from './side-buildings.json';

// All pieces are baked into static colour batches. Roof and layout provenance
// is recorded in CREDITS.md. Detached pick boxes never enter the draw list.
export function buildModel() {
  const group = new T.Group();
  const batches = new Map();
  const selectable = [];
  const colours = {
    earth: 0xc6bba3, stone: 0xbcb3a1, marble: 0xe2dac5, pavement: 0xc8bdad,
    wood: 0x6c3529, red: 0xaf5140, gold: 0xd5a34e, bright: 0xe5be73, 
    ochre: 0xbc8e4d, eave: 0x697563, pitch: 0x473f35, court: 0xc5b6a0,
    lawn: 0xa3ab88, water: 0x719f9e, tree: 0x778b67, pine: 0x556d57,
    minorRoof: 0x9b876b,
  };
  const boxGeometry = new T.BoxGeometry(1, 1, 1);
  const crownGeometry = new T.IcosahedronGeometry(1, 0);
  function piece(colour, geometry, x, y, z, rotation=0) {
    if (!batches.has(colour)) batches.set(colour, []);
    geometry.rotateY(rotation);
    geometry.translate(x, y, z);
    geometry.deleteAttribute('uv');
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    batches.get(colour).push(flat);
    if (flat !== geometry) geometry.dispose();
  }
  function box(colour, x, y, z, w, h, d, rotation=0) {
    piece(colour, boxGeometry.clone().scale(w,h,d),x,y,z,rotation);
  }
  function roof(x,y,z,w,d,rise,shape,rotation,major,colour) {
    const data = createCurvedRoofGeometry({ width:w, depth:d, rise, shape, segmentsX:major ? 18 : 10, segmentsZ:major ? 12 : 8 });
    piece(colour || (major ? 'gold' : 'ochre'),data.geometry,x,y,z,rotation);
    const ridge = shape === 'gable' ? w : data.ridgeHalf * 2;
    if (ridge > 1) box('bright',x,y+rise+.22,z,ridge,.5,.68,rotation);
    if (major) {
      for (const g of makeHipRidgeGeometry(data)) piece('bright',g,x,y+.08,z,rotation);
    }
  }
  function hall(def, rotation=0, major=false) {
    const {x,z,width:w,depth:d,eaveHeight:h,roofRise:rise,roof:shape}=def;
    const ground=def.baseY || 0, foot=def.baseHeight || .8;
    const eave=ground+foot+h;
    box('marble',x,ground+foot/2,z,w+3.8,foot,d+3.4,rotation);
    box('red',x,ground+foot+h/2,z,w*.89,h,d*.8,rotation);
    box('eave',x,eave-.65,z,w+1.8,1.35,d+.9,rotation);
    if (major) {
      for(const face of [-1,1]) {
        const localZ=face*(d*.45);
        for(let i=0;i<=(def.bays||5);i++) {
          const localX=w*(i/(def.bays||5)-.5)*.96;
          const xx=x+localX*Math.cos(rotation)+localZ*Math.sin(rotation);
          const zz=z-localX*Math.sin(rotation)+localZ*Math.cos(rotation);
          box('wood',xx,ground+foot+h*.45,zz,1.25,h*.9,1.25,rotation);
        }
      }
    }
    if(def.doubleEave) {
      const lower=ground+foot+(def.lowerEaveHeight || h*.60);
      roof(x,lower,z,w+5.4,d+5.4,rise*.63,shape,rotation,major);
      roof(x,eave,z,w+.8,d+.8,rise,shape,rotation,major);
    } else roof(x,eave,z,w+3.4,d+3.4,rise,shape,rotation,major);
    const id=({taihedian:'taihe',qianqinggong:'qianqing'})[def.id];
    if(id) {
      const region=new T.Mesh(new T.BoxGeometry(w+5,h+rise+foot,d+5));
      region.position.set(x,ground+(h+rise+foot)/2,z);
      region.updateMatrixWorld(); region.userData.id=id;
      selectable.push({id,region,anchor:new T.Vector3(x,eave+rise+2,z)});
    }
  }
  function simple(x,z,w,d,h,rise,shape='hip',baseY=0,rotation=0,doubleEave=false) {
    hall({x,z,width:w,depth:d,eaveHeight:h,roofRise:rise,roof:shape,baseY,doubleEave},rotation);
  }
  function wall(x,z,w,d,h) {
    box('red',x,h/2,z,w,h,d);
    box('bright',x,h+.16,z,w+.8,.65,d+.8);
  }
  function terrace(t) {
    box('marble',(t.minX+t.maxX)/2,t.height/2,(t.minZ+t.maxZ)/2,t.maxX-t.minX,t.height,t.maxZ-t.minZ);
  }
  function tree(x,z,size) {
    box('wood',x,size*.35,z,size*.15,size*.7,size*.15);
    piece('pine',crownGeometry.clone().scale(size*.49,size*.59,size*.48),x,size*.81,z);
    piece('tree',crownGeometry.clone().scale(size*.36,size*.42,size*.36),x-size*.13,size*1.03,z+size*.08);
  }
  const moat=WORLD.moat;
  box('earth',0,-4,-4,878,6,1080);
  box('water',0,-1,-4,871,1,1072);
  box('lawn',0,-.4,-4,moat.east-moat.west,1,moat.south-moat.north);
  box('pavement',0,.01,-3,697,.4,898);
  box('marble',0,.28,-9,10,.2,879);
  box('lawn',0,.27,-414,215,.2,72);
  const riverZ=x=>251+Math.sin(x/110*Math.PI*1.05)*3.2;
  for(let i=0;i<32;i++){
    const a=-110+220*i/32,b=-110+220*(i+1)/32;
    box('water',(a+b)/2,.45,riverZ((a+b)/2),b-a+.25,.28,7.6,-Math.atan2(riverZ(b)-riverZ(a),b-a));
  }
  for(const x of [-28,-13.5,0,13.5,28]){
    const w=x===0?9:5;
    box('marble',x,.75,riverZ(x),w,1,14);
    for(const side of [-1,1])box('marble',x+side*w/2,1.5,riverZ(x),.46,.7,14);
  }
  for(const t of [TERRACE.lower,TERRACE.middle,TERRACE.upper,...Object.values(REAR_PLATFORMS)]) terrace(t);
  for(let i=0;i<12;i++)box('marble',0,(i+1)*.32,172-i*1.3,30,(i+1)*.64,1.8);
  for(const def of CENTRAL_HALLS)hall(def,0,true);
  for(const p of PAVILIONS)simple(p.x,p.z,p.size,p.size,p.height,4,'pyramid',p.baseHeight,0,p.doubleEave);
  for(const c of [...SIDE_COURTYARDS,...SPECIAL_COURTYARDS]) {
    box('court',c.x,.32,c.z,c.width,.3,c.depth);
    for(const sign of [-1,1]){
      wall(c.x+sign*c.width/2,c.z,2,c.depth,4);
      const side=courtyardSideHall(c,sign);
      hall({...side,width:side.depth,depth:side.width},Math.PI/2);
      tree(c.x+sign*11,c.z+c.depth*.29,5+(c.treeSeed%3));
    }
    wall(c.x,c.z-c.depth/2,c.width,2,4);
    const gateWidth=c.gateWidth || 5;
    for(const sign of [-1,1])wall(c.x+sign*(c.width+gateWidth)/4,c.z+c.depth/2,(c.width-gateWidth)/2,2,4);
    simple(c.x,c.z+c.depth/2,gateWidth+4,4,4,1.7);
    hall(courtyardMainHall(c));
  }
  for(const w of WALLS) {
    if(!w.gap)wall(w.x,w.z,w.width,w.depth,w.height);
    else {
      const lo=w.z-w.depth/2,hi=w.z+w.depth/2;
      wall(w.x,(lo+w.gap.from)/2,w.width,w.gap.from-lo,w.height);
      wall(w.x,(hi+w.gap.to)/2,w.width,hi-w.gap.to,w.height);
    }
  }
  for(const g of GALLERIES)simple(g.x,g.z,g.length,6,4.2,2.1,'gable',0,g.rotation);
  // Side-court footprint envelopes use the separately attributed OSM extract.
  for(const [,x,z,w,d,a,h,rise] of sidePlan.buildings){
    box('wood',x,h/2,z,w*.9,h,d*.85,a);
    roof(x,h,z,w,d,rise,'hip',a,false,'minorRoof');
  }
  for(const s of [-1,1]){
    simple(s*348,-60,25,18,8.6,3,'hip',0,Math.PI/2);
    for(const side of [-1,1]){
      const x=s*348,z=side*452;
      box('red',x,5.6,z,22,11.2,22);simple(x,z,23,23,5,5,'hip',11);
      simple(x,z,13,13,6.5,4.8,'pyramid',14);
    }
    wall(s*82,440,17,69,9);simple(s*82,440,70,13,1.4,2,'gable',8.8,Math.PI/2);
    wall(s*65,418,34,17,9);simple(s*65,418,35,12,1.4,2,'gable',8.8);
    for(const z of [416,463])simple(s*82,z,14,14,4.8,3.5,'pyramid',9,0,true);
  }
  const {wumen,shenwumen,...innerGates}=GATE;
  for(const gate of [wumen,shenwumen]){
    box('red',0,gate.height/2,gate.z,gate.width,gate.height,gate.depth);
    box('marble',0,gate.height,gate.z,gate.width+1,.8,gate.depth+1);
    simple(0,gate.z,gate.width*.78,gate.depth*.56,9.6,7.5,'hip',gate.height,0,true);
    for(const side of [-1,0,1])box('pitch',side*gate.width*.21,3.1,gate.z+gate.depth/2+.12,5,6.2,.25);
  }
  for(const g of Object.values(innerGates))simple(g.x,g.z,g.width,g.depth,8.2,5,'xieshan',g.platform,0,true);
  for(const sign of [-1,1]){
    for(let z=-420;z<=420;z+=17)tree(358*sign,z,7+Math.abs(Math.sin(z*.8))*3);
    for(let x=38;x<315;x+=17)tree(sign*x,-464,8+(x%4));
    for(let i=0;i<16;i++)tree(sign*(16+(i%4)*21),-393-Math.floor(i/4)*13,6+(i*7%5));
    for(let z=213;z<410;z+=22)tree(sign*159,z,7+(z%3));
  }
  for(const [name,parts] of batches) {
    const g=mergeGeometries(parts);
    const material=new T.MeshLambertMaterial({color:colours[name],flatShading:false,side:T.DoubleSide});
    const mesh=new T.Mesh(g,material);mesh.castShadow=!['water','earth','pavement','lawn','court','marble'].includes(name);
    mesh.receiveShadow=true;group.add(mesh);parts.forEach(p=>p.dispose());
  }
  return {group,selectable};
}
