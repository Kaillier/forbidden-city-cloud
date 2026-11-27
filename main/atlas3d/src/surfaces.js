import * as T from 'three';
import brick from '../assets/ground_brick.webp';
import slab from '../assets/stone_slab.webp';
import tile from '../assets/roof_tile.webp';
import tileNormals from '../assets/roof_tile_n.webp';
import plaster from '../assets/wall_red.webp';
import lattice from '../assets/lattice_doors.webp';
import beam from '../assets/caihua_beam.webp';
import brackets from '../assets/dougong_band.webp';
import pedestal from '../assets/sumeru_band.webp';
import railing from '../assets/balustrade.webp';
import carving from '../assets/yulu.webp';

const images = { brick, slab, tile, plaster, lattice, beam, brackets, pedestal, railing, carving };
const inscriptions = ['太和殿', '中和殿', '保和殿', '乾清宫', '交泰殿', '坤宁宫', '钦安殿', '太和门', '乾清门', '坤宁门', '午门', '神武门', '东华门', '西华门'];
const traditional = { '宫': '宮', '宁': '寧', '钦': '欽', '门': '門', '东': '東', '华': '華' };
const columns = 4;
const rows = Math.ceil(inscriptions.length / columns);

function plaqueTexture() {
  const canvas = document.createElement('canvas');
  const w = 160, h = 224;
  canvas.width = columns * w;
  canvas.height = rows * h;
  const ctx = canvas.getContext('2d');
  inscriptions.forEach((name, i) => {
    const x = i % columns * w, y = Math.floor(i / columns) * h;
    ctx.fillStyle = '#523a25'; ctx.fillRect(x,y,w,h);
    ctx.fillStyle = '#d8aa58'; ctx.fillRect(x+3,y+3,w-6,h-6);
    ctx.fillStyle = '#7e5c32'; ctx.fillRect(x+7,y+7,w-14,h-14);
    ctx.fillStyle = '#142d3e'; ctx.fillRect(x+13,y+12,w-26,h-24);
    ctx.strokeStyle = '#c39750'; ctx.lineWidth = 2; ctx.strokeRect(x+18,y+17,w-36,h-34);
    // Painted corner scrolls leave the lettering clear at ground level.
    for (const dx of [-1,1]) for (const dy of [-1,1]) {
      const px=x+w/2+dx*(w/2-21), py=y+h/2+dy*(h/2-20);
      ctx.beginPath(); ctx.moveTo(px-dx*13,py); ctx.lineTo(px-dx*13,py-dy*5);
      ctx.lineTo(px-dx*5,py-dy*5); ctx.lineTo(px-dx*5,py-dy*15); ctx.stroke();
    }
    ctx.font = 'bold 48px "Songti SC","Noto Serif CJK SC","SimSun",serif';
    ctx.fillStyle = '#ffe5a4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    [...name].forEach((ch,j) => ctx.fillText(traditional[ch] || ch,x+w/2,y+h/2+(j-(name.length-1)/2)*53));
  });
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function inscriptionUV(geometry, name) {
  const index = inscriptions.indexOf(name);
  const col = index % columns, row = Math.floor(index / columns);
  const uv = geometry.getAttribute('uv');
  for (let i=0;i<uv.count;i++) {
    uv.setXY(i,(col+.008+.984*uv.getX(i))/columns,1-(row+.992-.984*uv.getY(i))/rows);
  }
}

export function makeSurfaceMaterials(onTextureLoad) {
  const loader = new T.TextureLoader();
  const materials = {};
  for (const [name, url] of Object.entries(images)) {
    const texture = loader.load(url,onTextureLoad);
    texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    const tint = { brick: 0xf4e6d3, slab: 0xfff3e0, tile: 0xffe2ac, plaster: 0xe1b29e,
      lattice: 0xebc7aa, beam: 0xfff7dd, brackets: 0xf5ffef }[name] || 0xfff8e9;
    const base = { color:tint, map:texture, side:T.DoubleSide, alphaTest:name==='railing' ? .55 : 0 };
    if(name==='tile') {
      const normalMap=loader.load(tileNormals,onTextureLoad);
      normalMap.wrapS=normalMap.wrapT=T.RepeatWrapping;
      normalMap.anisotropy=4;
      materials[name]=new T.MeshStandardMaterial({...base,normalMap,normalScale:new T.Vector2(.96,.86),roughness:.60});
    }else materials[name]=new T.MeshLambertMaterial(base);
  }
  materials.inscription = new T.MeshLambertMaterial({ map:plaqueTexture(), side:T.DoubleSide });
  return materials;
}

// Map each box face in real-world metres, before the piece is rotated and batched.
export function tileBox(geometry, metres) {
  const pos=geometry.getAttribute('position'), norm=geometry.getAttribute('normal'), uv=geometry.getAttribute('uv');
  for (let i=0;i<pos.count;i++) {
    const onTop=Math.abs(norm.getY(i))>.5, onEnd=Math.abs(norm.getX(i))>.5;
    const u=onEnd ? pos.getZ(i) : pos.getX(i);
    const v=onTop ? pos.getZ(i) : pos.getY(i);
    uv.setXY(i,u/metres,v/metres);
  }
}
