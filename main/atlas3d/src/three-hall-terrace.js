import { CENTRAL_HALLS, TERRACE } from './layout';

// The three joined courts and the lateral staircase at the waist follow
// PalaceBuilder / ThreeHallTerrace in forbidden-city-3d. These teaching-model
// dimensions register the narrowed plan to the existing hall centres and stair landings.
const halls=Object.fromEntries(CENTRAL_HALLS.map(h=>[h.id,h]));
const taihe=halls.taihedian, zhonghe=halls.zhonghedian, baohe=halls.baohedian;
const sideStairZ=zhonghe.z+zhonghe.depth*.30;
const decks=[TERRACE.lower,TERRACE.middle,TERRACE.upper];

function insetRing(ring,inset) {
  return ring.map(([x,z],i)=>{
    const before=ring[(i+ring.length-1)%ring.length],after=ring[(i+1)%ring.length];
    return [x+inset*(Math.sign(z-before[1])+Math.sign(after[1]-z)),
      z-inset*(Math.sign(x-before[0])+Math.sign(after[0]-x))];
  });
}

function railsAround(ring,sideFlights) {
  const edge=insetRing(ring,.23), rails=[];
  for(let i=0;i<edge.length;i++){
    const [x1,z1]=edge[i],[x2,z2]=edge[(i+1)%edge.length];
    if(i===0 || i===6) {
      const half=i===0?15.25:9.25,dir=Math.sign(x2-x1);
      rails.push([x1,z1,-dir*half,z1],[dir*half,z1,x2,z2]);
    }else if(i===3 || i===9){
      const {z,width}=sideFlights[0], dir=Math.sign(z2-z1);
      rails.push([x1,z1,x1,z-dir*width/2],[x1,z+dir*width/2,x2,z2]);
    }else rails.push([x1,z1,x2,z2]);
  }
  return rails;
}

export const THREE_HALL_TIERS = decks.map((deck,i)=>{
  const overhang=deck.maxX-TERRACE.upper.maxX;
  const southWidth=deck.maxX, waistWidth=zhonghe.width/2+8+overhang, northWidth=baohe.width/2+11+overhang;
  const s=deck.maxZ,n=deck.minZ;
  const front=taihe.z-taihe.depth/2-9-overhang;
  const rear=zhonghe.z-zhonghe.depth/2-8+overhang;
  const ring=[[-southWidth,s],[southWidth,s],[southWidth,front],[waistWidth,front],
    [waistWidth,rear],[northWidth,rear],[northWidth,n],[-northWidth,n],
    [-northWidth,rear],[-waistWidth,rear],[-waistWidth,front],[-southWidth,front]];
  const sections=[[southWidth,front,s],[waistWidth,rear,front],[northWidth,n,rear]]
    .map(([w,minZ,maxZ])=>({minX:-w,maxX:w,minZ,maxZ}));
  const lowY=i?decks[i-1].height:0;
  const sideFlights=[-1,1].map(dir=>({
    xToe:dir*(waistWidth+3.14),xEdge:dir*waistWidth,z:sideStairZ,
    width:5.2,lowY,highY:deck.height,treads:15
  }));
  return {...deck,lowY,ring,sections,rails:railsAround(ring,sideFlights),sideFlights};
});

export function threeHallFloorHeight(x,z,radius=0) {
  if(z<TERRACE.lower.minZ || z>TERRACE.lower.maxZ || Math.abs(x)>TERRACE.lower.maxX)return 0;
  let y=0;
  for(const tier of THREE_HALL_TIERS) {
    if(tier.sections.some(s=>x>=s.minX&&x<=s.maxX&&z>=s.minZ&&z<=s.maxZ))y=tier.height;
    for(const f of tier.sideFlights) {
      if(Math.abs(z-f.z)>f.width/2-.22-radius)continue;
      const t=(x-f.xToe)/(f.xEdge-f.xToe);
      if(t>=0&&t<=1)y=Math.max(y,f.lowY+(f.highY-f.lowY)*Math.min(f.treads,1+Math.floor(t*f.treads))/f.treads);
    }
  }
  return y;
}
