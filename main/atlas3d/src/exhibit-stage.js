import * as T from 'three';
import { createGroundOcclusion, applyGroundOcclusion } from './ground-occlusion';

// The map's earth block is 878 × 1080 m, centred at z = −4, with its underside at y = −7.
const halfWidth = 439;
const halfDepth = 540;
const centreZ = -4;

// Each ring follows the outline of the table, with short mitres on the corners.
function perimeter(overhang, y) {
  const w = halfWidth + overhang, d = halfDepth + overhang, cut = 3;
  return [
    [-w+cut,y,-d], [w-cut,y,-d], [w,y,-d+cut], [w,y,d-cut],
    [w-cut,y,d], [-w+cut,y,d], [-w,y,d-cut], [-w,y,-d+cut]
  ];
}

function mount() {
  // A dark stone bevel and one brass inlay surround a recessed lower edge.
  const sections = [
    { overhang: -1, y: -7, colour: 0x454b3f },
    { overhang: 5.8, y: -7, colour: 0x6f705c },
    { overhang: 7, y: -8.4, colour: 0x454b41 },
    { overhang: 7, y: -10.4, colour: 0xb19969 },
    { overhang: 7, y: -11.9, colour: 0x41473e },
    { overhang: 7, y: -16.1, colour: 0x303730 },
    { overhang: 4, y: -18.4, colour: 0x222b26 },
    { overhang: .5, y: -18.4, colour: 0x252e28 },
    { overhang: .5, y: -20 }
  ];
  const positions = [], colours = [];
  for (let i=0; i<sections.length-1; i++) {
    const current = sections[i], next = sections[i+1];
    const inner = perimeter(current.overhang,current.y);
    const outer = perimeter(next.overhang,next.y);
    const colour = new T.Color(current.colour);
    for (let j=0;j<inner.length;j++) {
      const k=(j+1)%inner.length;
      for (const point of [inner[j],inner[k],outer[k],inner[j],outer[k],outer[j]]) {
        positions.push(...point);
        colours.push(colour.r,colour.g,colour.b);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry,new T.MeshStandardMaterial({
    vertexColors:true, roughness:.7, metalness:.12
  }));
  mesh.name = 'Stone mount with bronze inlay';
  return mesh;
}

function contactShadow() {
  // Bake a broad penumbra and a shorter contact shadow around the rectangular footprint.
  const margin = 115, scale = .5;
  const w = 2 * (halfWidth + margin), d = 2 * (halfDepth + margin);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(d * scale);
  const ctx = canvas.getContext('2d');
  for (const [blur,alpha] of [[20,.45],[5,.6]]) {
    ctx.shadowColor = 'rgba(0,0,0,' + alpha + ')';
    ctx.shadowBlur = blur;
    ctx.fillRect(margin*scale,margin*scale,2*halfWidth*scale,2*halfDepth*scale);
  }
  const map = new T.CanvasTexture(canvas);
  const material = new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false
  });
  const plane = new T.Mesh(new T.PlaneGeometry(w,d),material);
  plane.name = 'Contact shadow';
  plane.rotation.x = -Math.PI/2;
  plane.position.set(3,-20.2,-2);
  return plane;
}

export function createExhibitStage() {
  const group = new T.Group();
  group.name = 'Exhibit mount';
  group.position.z = centreZ;
  group.add(mount(),contactShadow());
  return group;
}

// A scale model is viewed from much farther away than the walk camera. Compress
// the contrast of the original stone and glaze maps into a chosen pigment range
// so their surfaces still carry texture when a whole courtyard fits on screen.
function scaleMaterial(colour, texture, textureWeight, roughness, vertexColors=false) {
  const material=new T.MeshStandardMaterial({
    color:colour, map:texture, roughness, side:T.DoubleSide, vertexColors
  });
  if(texture) {
    material.onBeforeCompile = shader => {
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
        vec4 sampleColour = texture2D(map, vMapUv);
        float grain = dot(sampleColour.rgb, vec3(.2126,.7152,.0722));
        diffuseColor.rgb *= mix(1.0, .58 + 2.0 * grain, ${textureWeight.toFixed(2)});
      `);
    };
    material.customProgramCacheKey=()=>String(textureWeight);
  }
  return material;
}

function modelWater() {
  const size=128, pixels=new Uint8Array(size*size*4), tau=2*Math.PI;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x=i*tau/size, y=j*tau/size;
    const swell=Math.sin(2*x+y+.7*Math.sin(y))*.35;
    const ripple=Math.sin(6*y+2*x+1.6*Math.sin(x-y)+swell);
    const glint=Math.max(0,ripple)*Math.max(0,Math.cos(3*y-x+.5*Math.cos(x)));
    const value=Math.round(207+19*ripple+26*glint*glint);
    const n=(j*size+i)*4;
    pixels[n]=pixels[n+1]=pixels[n+2]=value;pixels[n+3]=255;
  }
  const map=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return new T.MeshPhongMaterial({
    color:0x638e89, map, bumpMap:map, bumpScale:.29, specular:0x91aaa4, shininess:36
  });
}

function exhibitMaterials(group) {
  const texture = name => group.getObjectByName(name).material.map;
  const brick=texture('brick'), slab=texture('slab'), tile=texture('tile');
  const glazed=scaleMaterial(0xdca541,tile,.86,.57);
  const walkTile=group.getObjectByName('tile').material;
  glazed.normalMap=walkTile.normalMap;
  glazed.normalScale.copy(walkTile.normalScale);
  const display = {
    brick:scaleMaterial(0xbdbbb0,brick,.82,.94),
    court:scaleMaterial(0xaaa99b,brick,.58,.90),
    slab:scaleMaterial(0xe8e5d8,slab,.56,.82),
    minorRoof:scaleMaterial(0x747a74,tile,.40,.68,true),
    minorRidge:scaleMaterial(0x83877d,null,0,.69),
    ochre:scaleMaterial(0xc09657,tile,.45,.58),
    tile:glazed,
    water:modelWater()
  };
  const contact=createGroundOcclusion();
  for(const name of ['brick','court','slab'])applyGroundOcclusion(group.getObjectByName(name),display[name],contact);
  return display;
}

const galleryMaterials=new WeakMap();

export function setExhibitAppearance(model,enabled) {
  const group=model?.group || model;
  if(!group)return;
  let surfaces=galleryMaterials.get(group);
  if(!surfaces){
    if(!enabled)return;
    surfaces=Object.entries(exhibitMaterials(group)).map(([name,display])=>{
      const mesh=group.getObjectByName(name);
      return {mesh,original:mesh.material,display};
    });
    galleryMaterials.set(group,surfaces);
  }
  for(const {mesh,original,display} of surfaces) mesh.material=enabled ? display : original;
}
