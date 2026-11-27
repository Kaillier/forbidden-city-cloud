import * as T from 'three';
import { CENTRAL_HALLS, GATE } from './layout';
import { precinctFootprints } from './precincts';
import { CORNER_TOWERS, OUTER_GATES } from './city-boundary';

// Bake the diffuse contact shadows against the same registered plans as the
// masonry. Only walkable upper faces sample this chart, never the roof tiles.
const width=880, depth=1088, resolution=1024;
function chart() {
  const c=document.createElement('canvas');
  c.width=c.height=resolution;
  return c;
}
export function createGroundOcclusion() {
  const mask=chart(), output=chart();
  const ctx=mask.getContext('2d'), shade=output.getContext('2d');
  ctx.setTransform(resolution/width,0,0,resolution/depth,resolution*.5,resolution*.5);
  const shapes=new Path2D();
  for(const b of precinctFootprints){
    const ring=b.ring;
    shapes.moveTo(...ring[0]);
    for(let i=1;i<ring.length;i++)shapes.lineTo(...ring[i]);
    shapes.closePath();
  }
  for(const b of [...CENTRAL_HALLS,...Object.values(GATE),...Object.values(OUTER_GATES),...CORNER_TOWERS]){
    const across=b.rotation ? b.depth : b.width, along=b.rotation ? b.width : b.depth;
    shapes.rect((b.x||0)-across/2,b.z-along/2,across,along);
  }
  ctx.fillStyle='#080808';
  ctx.fill(shapes);
  shade.fillStyle='white';shade.fillRect(0,0,resolution,resolution);
  for(const [pixels,alpha] of [[6,.43],[1.55,.46]]){
    shade.filter='blur('+pixels+'px)';shade.globalAlpha=alpha;
    shade.drawImage(mask,0,0);
  }
  const texture=new T.CanvasTexture(output);
  texture.channel=1;
  return texture;
}

export function applyGroundOcclusion(mesh,material,texture) {
  const g=mesh.geometry,position=g.getAttribute('position'),normal=g.getAttribute('normal');
  const coords=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    // The outer texel is white and is safe for the non-ground parts of these batches.
    if(normal.getY(i)<.65 || position.getY(i)>9)continue;
    coords[i*2]=.5+position.getX(i)/width;
    coords[i*2+1]=.5-position.getZ(i)/depth;
  }
  g.setAttribute('uv1',new T.BufferAttribute(coords,2));
  material.aoMap=texture;
}
