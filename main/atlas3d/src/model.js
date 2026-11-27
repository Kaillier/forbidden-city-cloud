import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { CENTRAL_HALLS, GATE, REAR_PLATFORMS, TERRACE } from './layout';
import { createCurvedRoofGeometry, makeHipRidgeGeometry } from './roof';
import { addPrecincts } from './precincts';
import { addCityBoundary } from './city-boundary';
import { THREE_HALL_TIERS } from './three-hall-terrace';
import { buildCourtAndBridges } from './jinshui';
import { makeSurfaceMaterials, tileBox } from './surfaces';
import { palaceDetails } from './architecture-detail';
import { addCornice, sampledRoofHeight } from './eaves';
import { addTerraceObjects } from './terrace-objects';

// All pieces are baked into static material batches. Roof and layout provenance
// is recorded in CREDITS.md. Detached pick boxes never enter the draw list.
export function buildModel(onTextureLoad) {
  const group = new T.Group();
  const batches = new Map();
  const selectable = [];
  const surfaces = makeSurfaceMaterials(onTextureLoad);
  const colours = {
    earth: 0xc6bba3, stone: 0xbcb3a1, marble: 0xe2dac5, pavement: 0xc8bdad,
    wood: 0x6c3529, red: 0xaf5140, gold: 0xd5a34e, bright: 0xe5be73, 
    ochre: 0xbc8e4d, eave: 0x697563, pitch: 0x473f35, court: 0xc5b6a0,
    lawn: 0xa3ab88, water: 0x719f9e, tree: 0x778b67, pine: 0x556d57,
    soffit: 0x624632, teal: 0x44796f, blue: 0x33596a, bronze: 0x555746,
    minorRoof: 0x9b876b, minorRidge: 0xe5be73, column: 0x943e2a, beamWood: 0x564c3d, goldTrim: 0xc39855,
  };
  const boxTileSize={brick:4,slab:5.8,plaster:4,court:4};
  const exhibitUV=new Set(['minorRoof','ochre','water','court']);
  const boxGeometry = new T.BoxGeometry(1, 1, 1);
  const crownGeometry = mergeVertices(new T.IcosahedronGeometry(1, 1).deleteAttribute('uv'));
  function piece(colour, geometry, x, y, z, rotation=0) {
    if (!batches.has(colour)) batches.set(colour, []);
    geometry.rotateY(rotation);
    geometry.translate(x, y, z);
    if (colour==='water') tileBox(geometry,32);
    if (!surfaces[colour] && !exhibitUV.has(colour)) geometry.deleteAttribute('uv');
    // Keep shared roof, column and foliage vertices when batching the full city.
    // A batch must use the same indexing convention for every geometry.
    if (!geometry.index) {
      const count = geometry.getAttribute('position').count;
      const indices = count <= 65535 ? new Uint16Array(count) : new Uint32Array(count);
      for (let i = 0; i < count; i++) indices[i] = i;
      geometry.setIndex(new T.BufferAttribute(indices,1));
    }
    batches.get(colour).push(geometry);
  }
  function box(colour, x, y, z, w, h, d, rotation=0) {
    const g=boxGeometry.clone().scale(w,h,d);
    const tileSize=boxTileSize[colour];
    if(tileSize)tileBox(g,tileSize);
    piece(colour,g,x,y,z,rotation);
  }
  function roof(x,y,z,w,d,rise,shape,rotation,major,colour,tone=1) {
    const nx=major ? 32 : 10, nz=major ? 24 : 8;
    const data = createCurvedRoofGeometry({ width:w, depth:d, rise, shape, segmentsX:nx, segmentsZ:nz });
    if(colour==='minorRoof'){
      const count=data.geometry.getAttribute('position').count;
      data.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(count*3).fill(tone),3));
    }
    piece(colour || (major ? 'tile' : 'ochre'),data.geometry,x,y,z,rotation);
    const ridge = shape === 'gable' ? w : data.ridgeHalf * 2;
    if (ridge > 1) box(colour==='minorRoof'?'minorRidge':'bright',x,y+rise+.22,z,ridge,.5,.68,rotation);
    if (major) {
      const fitted={...data,heightAt:sampledRoofHeight(data,nx,nz)};
      for (const g of makeHipRidgeGeometry(fitted)) piece('bright',g,x,y-.08,z,rotation);
      addCornice(data,(material,g)=>piece(material,g,x,y,z,rotation));
      // Ridge ornaments are kept in the gilded-ridge batch.
      if(ridge>2) for(const side of [-1,1]) {
        const shape=new T.Shape();
        shape.moveTo(-.98,0);shape.quadraticCurveTo(-.20,.42,.02,1.70);
        shape.quadraticCurveTo(.82,1.03,.83,.12);shape.lineTo(.56,-.12);shape.closePath();
        const ornament=new T.ExtrudeGeometry(shape,{depth:.36,bevelEnabled:false,curveSegments:5});
        ornament.scale(side,1,1);ornament.translate(side*ridge*.5,rise,.0);
        piece('bright',ornament,x,y,z,rotation);
      }
    }
  }
  function hall(def, rotation=0, major=false) {
    const {x,z,width:w,depth:d,eaveHeight:h,roofRise:rise,roof:shape}=def;
    const ground=def.baseY || 0, foot=def.baseHeight || .8;
    const eave=ground+foot+h;
    if(major) details.hall(def);
    else {
      box('marble',x,ground+foot/2,z,w+3.8,foot,d+3.4,rotation);
      box('red',x,ground+foot+h/2,z,w*.89,h,d*.8,rotation);
      box('eave',x,eave-.65,z,w+1.8,1.35,d+.9,rotation);
      if(def.doubleEave) {
        const lower=ground+foot+(def.lowerEaveHeight || h*.60);
        roof(x,lower,z,w+5.4,d+5.4,rise*.63,shape,rotation,false);
        roof(x,eave,z,w+.8,d+.8,rise,shape,rotation,false);
      } else roof(x,eave,z,w+3.4,d+3.4,rise,shape,rotation,false);
    }
    const id=({taihedian:'taihe',qianqinggong:'qianqing'})[def.id];
    if(id) {
      const region=new T.Mesh(new T.BoxGeometry(w+5,h+rise+foot,d+5));
      region.position.set(x,ground+(h+rise+foot)/2,z);
      region.updateMatrixWorld(); region.userData.id=id;
      selectable.push({id,region,anchor:new T.Vector3(x,eave+rise+2,z)});
    }
  }
  // A trunk with offset branch crowns reads as a single tree from both eye level and the gallery.
  function tree(x,z,size) {
    const angle = (Math.sin(x*2.7+z*.82)+1)*Math.PI;
    const spread = size*(.32+.07*Math.cos(x+z));
    piece('wood',new T.CylinderGeometry(size*.043,size*.069,size*.64,7),x,size*.32,z);
    for(let i=0;i<5;i++){
      const phase=angle+i*2.4;
      const r=(4-i)*spread*.16;
      const w=spread*(1-i*.08);
      const crown=crownGeometry.clone().scale(w,size*(.23+i*.012),w*.84);
      piece(i===0 || i===2?'pine':'tree',crown,
        x+Math.cos(phase)*r,size*(.48+i*.09),z+Math.sin(phase)*r,phase);
    }
  }
  const details=palaceDetails({box,piece,roof});
  box('earth',0,-4,-4,878,6,1080);
  buildCourtAndBridges({box,piece});
  box('lawn',0,.27,-414,215,.2,72);
  // Garden paths, the south forecourt and the lanes leading to each palace gate follow
  // the local Terrain.tsx plan from digital-forbidden-city. They are flush paving.
  box('court',0,.22,469,290,.09,52);
  for(const side of [-1,1]) box('slab',side*32,.40,-421,42,.06,2.5);
  const gardenPath=new T.RingGeometry(21,24,64);
  gardenPath.rotateX(-Math.PI/2);
  tileBox(gardenPath,5.8);
  piece('slab',gardenPath,0,.43,-414);
  for(const t of THREE_HALL_TIERS) details.threeHallTier(t);
  for(const t of Object.values(REAR_PLATFORMS)) details.terrace(t);
  addTerraceObjects({piece});
  const {frontStair,rearStair}=TERRACE;
  details.steps(0,30,frontStair.lowZ,frontStair.highZ,.25,frontStair.highY,26);
  details.steps(0,18,rearStair.lowZ,rearStair.highZ,.25,rearStair.highY,26);
  details.steps(0,16,-211,REAR_PLATFORMS.qianqing.maxZ,.25,REAR_PLATFORMS.qianqing.height,9);
  for(const def of CENTRAL_HALLS)hall(def,0,true);
  addPrecincts({piece,box,tree});
  addCityBoundary({piece,box,roof,tree});
  const gateNames={taihemen:'太和门',qianqingmen:'乾清门',kunningmen:'坤宁门'};
  for(const [id,name] of Object.entries(gateNames))details.gate(name,GATE[id],false);
  for(const [name,parts] of batches) {
    const g=mergeGeometries(parts);
    const material=surfaces[name] || new T.MeshLambertMaterial({color:colours[name],flatShading:false,side:T.DoubleSide});
    const mesh=new T.Mesh(g,material);mesh.castShadow=!['water','earth','brick','slab','lawn','court','marble','railing','carving'].includes(name);
    mesh.name=name;mesh.receiveShadow=true;group.add(mesh);parts.forEach(p=>p.dispose());
  }
  boxGeometry.dispose();crownGeometry.dispose();
  return {group,selectable};
}
