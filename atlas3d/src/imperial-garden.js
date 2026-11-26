import * as T from 'three';
import {createCurvedRoofGeometry} from './roof';

// Building positions are registered to Qin'an Hall, with east at +X and north
// at −Z. The relative plan follows the anchors in forbidden-city-3d/data.
// Pavilion forms follow the Palace Museum entries 236521, 236498, 236443 and 236490.
export const GARDEN_PAVILIONS = [
  {id:'wanchunting', name:'万春亭', x:48.5, z:-396.2, size:9.8, height:9.2, baseHeight:1.10, kind:'cross'},
  {id:'qianqiuting', name:'千秋亭', x:-50.5, z:-395.6, size:9.8, height:9.2, baseHeight:1.10, kind:'cross'},
  {id:'fubiting', name:'浮碧亭', x:49.3, z:-419.0, size:9.6, height:7.2, baseHeight:1.65, kind:'bridge'},
  {id:'chengruiting', name:'澄瑞亭', x:-49.4, z:-418.6, size:9.6, height:7.2, baseHeight:1.65, kind:'bridge'},
  {id:'yujingting', name:'御景亭', x:28, z:-430.5, size:6.7, height:5.8, baseHeight:9.0, kind:'summit'}
];

const ground=.38;
const summit=GARDEN_PAVILIONS.find(p=>p.kind==='summit');
const halfPoolWidth=9.8, halfPoolDepth=5.7, halfBridge=4.25;
const crossCore=2.38, armHalf=1.52, armEnd=3.84;
const trees=[
  [-18,-390,9],[-27,-384,6.8],[-33,-402,7.5],[-17,-439,8.5],
  [-36,-437,9.9],[-65,-405,9],[-78,-394,7.5],[-75,-435,8],[-87,-425,6.9],
  [17,-390,8.3],[31,-383.5,6.6],[33,-403,8.5],[11,-437,7],
  [66,-405,9.3],[77,-390,7.5],[80,-428,8.8],[57,-437,7.3]
];

// Building decks and approach treads share this plan with floor-height sampling.
const decks={
  cross:{w:4.8,n:4.8,s:4.8,run:2.2,stepHalf:1.24,steps:4},
  bridge:{w:halfBridge,n:halfPoolDepth,s:7.35,run:3.2,stepHalf:1.52,steps:6}
};
export function gardenFloorHeight(x,z){
  if(z> -383 || z< -438 || Math.abs(x)>64)return 0;
  let y=0;
  for(const p of GARDEN_PAVILIONS){
    if(p.kind==='summit')continue;
    const dx=x-p.x,dz=z-p.z, a=decks[p.kind];
    if(Math.abs(dx)<=a.w && dz>=-a.n && dz<=a.s) return p.baseHeight;
    const d=Math.abs(dx)<=a.stepHalf ? Math.max(dz-a.s,-dz-a.n) :
      p.kind==='cross' && Math.abs(dz)<=a.stepHalf ? Math.abs(dx)-a.w : -1;
    if(d>=0 && d<a.run){
      const tread=Math.max(1,a.steps-Math.floor(d*a.steps/a.run));
      y=Math.max(y,ground+(p.baseHeight-ground)*tread/a.steps);
    }
  }
  return y;
}

// Gap centres on both axes are kept clear of panels. The same short edges
// control the enclosure geometry and the player's footprint checks.
function postsAndPanels(p,post,panel){
  const put=(x,z)=>post(p.x+x,p.z+z);
  const edge=(x,z,w,d)=>panel(p.x+x,p.z+z,w,d);
  if(p.kind==='cross'){
    for(const sign of [-1,1])for(const side of [-1,1]){
      put(sign*crossCore,side*crossCore);
      put(sign*armEnd,side*armHalf);put(sign*armHalf,side*armEnd);
      edge(sign*(crossCore+armEnd)/2,side*armHalf,armEnd-crossCore,.17);
      edge(sign*armHalf,side*(crossCore+armEnd)/2,.17,armEnd-crossCore);
      edge(sign*crossCore,side*(crossCore+armHalf)/2,.17,crossCore-armHalf);
      edge(sign*(crossCore+armHalf)/2,side*crossCore,crossCore-armHalf,.17);
    }
  }else if(p.kind==='bridge'){
    for(const x of [-3.8,-1.38,1.38,3.8]){
      put(x,-3.8);put(x,3.8);put(x,6.32);
    }
    for(const sign of [-1,1]){
      put(sign*3.8,-1.35);put(sign*3.8,1.35);
      edge(sign*3.85,.1,.23,7.8);
      for(const z of [-3.8,6.32])edge(sign*2.62,z,2.28,.21);
    }
  }else{
    for(const sx of [-1,1])for(const sz of [-1,1])put(sx*2.32,sz*2.32);
  }
}

// Allow the bridge's central stone deck to cross the pond while the open
// water on either side remains impassable. The summit's rockwork is solid.
export function addGardenObstacles(obstacle){
  for(const p of GARDEN_PAVILIONS){
    if(p.kind==='summit')continue;
    postsAndPanels(p,(x,z)=>obstacle(x,z,.37,.37),obstacle);
    if(p.kind==='bridge')for(const s of [-1,1]){
      obstacle(p.x+s*(halfPoolWidth+halfBridge)/2,p.z,halfPoolWidth-halfBridge,2*halfPoolDepth);
    }
  }
  const {x,z}=summit;
  for(const [dz,w] of [[-6.1,11],[-3.5,18.1],[0,21.1],[3.5,19.3],[6.1,11.5]]) {
    const depth=Math.abs(dz)>5?2.4:3.6;
    if(dz>=3.5){
      // The south-facing stone grotto is shallow and closed at the rear.
      const wall=w/2-1.62;
      for(const side of [-1,1])obstacle(x+side*(1.62+wall/2),z+dz,wall,depth);
    }else obstacle(x,z+dz,w,depth);
  }
  obstacle(x,z+3.5,3.3,1.1);
  for(const [x,z,h] of trees)obstacle(x,z,h*.115,h*.115);
}

function stairFlights({box},p){
  const a=decks[p.kind],cross=p.kind==='cross';
  for(let side=0;side<(cross?4:2);side++){
    for(let i=0;i<a.steps;i++){
      const t=(i+.5)*a.run/a.steps;
      const top=ground+(p.baseHeight-ground)*(1-i/a.steps);
      const d=side===0?a.s+t:side===1?-a.n-t:side===2?a.w+t:-a.w-t;
      box('slab',p.x+(side>1?d:0),(top+ground)/2,p.z+(side<2?d:0),
        side<2?a.stepHalf*2:a.run/a.steps,top-ground,side<2?a.run/a.steps:a.stepHalf*2);
    }
  }
}

function bridgeDeck({box,piece},p){
  const {x,z}=p, h=p.baseHeight;
  box('water',x,.422,z,halfPoolWidth*2,.045,halfPoolDepth*2);
  for(const s of [-1,1]){
    box('stone',x+s*(halfPoolWidth+.13),.47,z,.26,.20,halfPoolDepth*2+.52);
    // The rim beside the water ends at the bridge itself.
    for(const k of [-1,1])box('stone',x+k*(halfPoolWidth+halfBridge)/2,.47,z+s*(halfPoolDepth+.13),
      halfPoolWidth-halfBridge,.20,.26);
  }
  // A genuine through-vault opens east and west, above the pool.
  const profile=new T.Shape();
  profile.moveTo(-halfPoolDepth,ground);profile.lineTo(-halfPoolDepth,h);
  profile.lineTo(7.35,h);profile.lineTo(7.35,ground);profile.lineTo(3.2,ground);
  profile.quadraticCurveTo(0,ground+1.65,-3.2,ground);
  profile.closePath();
  const arch=new T.ExtrudeGeometry(profile,{depth:halfBridge*2,bevelEnabled:false,curveSegments:10});
  arch.translate(0,0,-halfBridge).rotateY(-Math.PI/2);
  piece('stone',arch,x,0,z);
  box('slab',x,h-.035,z+(7.35-halfPoolDepth)/2,2*halfBridge+.12,.07,halfPoolDepth+7.35);
}

function stem(piece,material,a,b,r0,r1,sides=7){
  const start=new T.Vector3(...a), delta=new T.Vector3(...b).sub(start);
  const g=new T.CylinderGeometry(r1,r0,delta.length(),sides);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));
  piece(material,g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
}

function finial(piece,p,y,scale=1){
  const profile=[[.31,0],[.32,.12],[.17,.24],[.30,.48],[.20,.67],[.12,.73],[.14,.86],[.05,1.05]];
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r*scale,h*scale)),16);
  piece('goldTrim',g,p.x,y,p.z);
}

function smallRoof(piece,colour,x,y,z,w,d,rise,shape,angle=0){
  const data=createCurvedRoofGeometry({width:w,depth:d,rise,shape,segmentsX:16,segmentsZ:12});
  piece(colour,data.geometry,x,y,z,angle);
  function roll(points,radius,key){
    const curve=new T.CatmullRomCurve3(points);
    piece(key,new T.TubeGeometry(curve,10,radius,5,false),x,y,z,angle);
  }
  const sample=(dx,dz,lift)=>new T.Vector3(dx,data.heightAt(dx,dz)+lift,dz);
  const ridge=shape==='gable'?w/2:data.ridgeHalf;
  if(ridge>.01)roll([new T.Vector3(-ridge,rise+.045,0),new T.Vector3(0,rise+.045,0),new T.Vector3(ridge,rise+.045,0)],.093,'goldTrim');
  if(shape!=='gable')for(const sx of [-1,1])for(const sz of [-1,1]){
    const points=[];
    for(let i=0;i<=10;i++){
      const t=i/10;
      points.push(sample(sx*(ridge+(w/2-ridge)*t),sz*d*t/2,.04));
    }
    roll(points,.087,'goldTrim');
  }
  for(let side=0;side<4;side++){
    const pts=[];
    for(let i=0;i<=10;i++){
      const t=i/5-1;
      pts.push(sample([t*w/2,w/2,-t*w/2,-w/2][side],[d/2,-t*d/2,-d/2,t*d/2][side],.016));
    }
    roll(pts,.061,colour==='teal'?'bright':'ochre');
  }
  if(colour==='teal'){
    // Slightly raised tile rolls run down each green face; the gold trim
    // stays confined to the hips and the eave as on the bridge pavilions.
    for(let side=0;side<(shape==='gable'?2:4);side++){
      const end=side>=2;
      const width=end?d:w, depth=end?w:d;
      const n=Math.floor(width/.46);
      for(let k=1;k<n;k++){
        const along=width*(k/n-.5),t0=shape==='gable' ? .02 :Math.abs(along)/(width*.5)+.015;
        if(t0>=.97)continue;
        const points=[];
        for(let i=0;i<=5;i++){
          const t=t0+(.97-t0)*i/5,down=(side%2===0?1:-1)*depth*.5*t;
          points.push(sample(end?down:along,end?along:down,.036));
        }
        const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),5,.045,4,false);
        piece('teal',g,x,y,z,angle);
      }
    }
  }
}

function pavilion(api,p){
  const {box,piece}=api,{x,z}=p;
  const h=p.baseHeight;
  if(p.kind==='bridge')bridgeDeck(api,p);
  else box('slab',x,(h+(p.kind==='summit'?h-.32:ground))/2,z,
    p.kind==='summit'?6.2:9.6,p.kind==='summit' ? .32 : h-ground,p.kind==='summit'?6.2:9.6);
  if(p.kind!=='summit')stairFlights(api,p);
  const lintel=h+(p.kind==='summit'?3.05:p.kind==='cross'?3.95:3.85);
  postsAndPanels(p,(px,pz)=>{
    piece('column',new T.CylinderGeometry(.15,.18,lintel-h,10),px,(lintel+h)/2,pz);
    piece('marble',new T.CylinderGeometry(.24,.29,.17,10),px,h+.085,pz);
  },(px,pz,w,d)=>{
    const tall=p.kind==='cross';
    box(tall?'teal':'marble',px,h+(tall ? .41 : .35),pz,w,tall?.82:.7,d);
    if(tall)box('lattice',px,h+1.76,pz,w,1.88,d);
    box('beamWood',px,lintel-.14,pz,w+.12,.28,d+.12);
  });
  if(p.kind==='cross'){
    // Four lower hipped arms, then a circular clerestory and umbrella-shaped upper roof.
    smallRoof(piece,'tile',x,lintel,z,6.12,6.12,1.38,'pyramid');
    for(const side of [-1,1]){
      smallRoof(piece,'tile',x,lintel-.08,z+side*3.18,4.39,2.82,1.18,'hip');
      smallRoof(piece,'tile',x+side*3.18,lintel-.08,z,4.39,2.82,1.18,'hip',Math.PI/2);
      box('beam',x,lintel-.32,z+side*armEnd,armHalf*2+.38,.42,.34);
      box('beam',x+side*armEnd,lintel-.32,z,.34,.42,armHalf*2+.38);
    }
    const drumTop=lintel+2.14;
    piece('column',new T.CylinderGeometry(2.39,2.60,1.37,24),x,drumTop-.67,z);
    for(let i=0;i<16;i++){
      const a=(i+.5)*2*Math.PI/16;
      box('lattice',x+2.49*Math.sin(a),drumTop-.67,z+2.49*Math.cos(a),.77,.62,.065,a);
    }
    piece('brackets',new T.CylinderGeometry(2.71,2.56,.42,32),x,drumTop-.22,z);
    const soffit=new T.LatheGeometry([new T.Vector2(2.62,-.34),new T.Vector2(3.46,-.07)],48);
    piece('soffit',soffit,x,drumTop,z);
    const points=[[3.43,-.06],[3.56,.04],[3.29,.22],[2.39,.46],[1.55,.87],[.77,1.47],[.22,2.12]];
    const roundRoof=new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),48);
    const uv=roundRoof.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7,uv.getY(i)*1.2);
    piece('tile',roundRoof,x,drumTop,z);
    finial(piece,p,drumTop+2.11,p.id==='qianqiuting'?1.13:1);
  }else{
    const w=p.kind==='summit'?6.65:9.64, rise=p.kind==='summit'?2.05:2.67;
    if(p.kind==='bridge'){
      smallRoof(piece,'teal',x,lintel-.24,z+4.58,9.28,5.32,1.05,'gable');
      box('beam',x,lintel-.19,z+6.32,8.02,.38,.34);
    }
    for(const sign of [-1,1]){
      const edge=p.kind==='summit'?2.32:3.8;
      box('beam',x,lintel-.13,z+sign*edge,edge*2+.38,.38,.38);
      box('beam',x+sign*edge,lintel-.13,z,.38,.38,edge*2+.04);
    }
    smallRoof(piece,'teal',x,lintel+.07,z,w,w,rise,'pyramid');
    finial(piece,p,lintel+rise+.03,.86);
  }
}

function seeded(seed){
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function rockery({piece,box}) {
  const {x,z}=summit, random=seeded(43);
  // Contiguous limestone mass topped with a dressed stone platform. Offset
  // strata and exposed boulders break up the silhouette without a terrain grid.
  const rings=[[.0,1],[1.1,.99],[1.55,.91],[2.45,.95],[3.55,.82],[4.1,.84],[5.3,.70],[6.35,.63],[7.6,.46],[8.5,.39]];
  const n=24, vertices=[],indices=[],uv=[];
  for(let j=0;j<rings.length;j++){
    const [h,rad]=rings[j];
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n;
      const skew=1+.078*Math.sin(3*a+.2)+.034*Math.cos(7*a)+.035*Math.cos(5*a+j*.73);
      const px=Math.sin(a)*10.35*rad*skew;
      let pz=Math.cos(a)*7.1*rad*skew;
      if(pz>0 && Math.abs(px)<3.65 && h<3.85)pz=Math.min(pz,3.55);
      const y=h+(j===0||j===rings.length-1?0:.23*Math.sin(3*a+j*.24));
      vertices.push(px,y,pz);uv.push(i/n,h/4);
      if(j>0){const d=j*n+i,c=j*n+(i+1)%n;indices.push(d-n,c-n,d,c-n,c,d);}
    }
  }
  const top=vertices.length/3;vertices.push(0,8.5,0);uv.push(.5,.5);
  for(let i=0;i<n;i++){const last=(rings.length-1)*n;indices.push(last+i,last+(i+1)%n,top);}
  const g=new T.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  piece('stone',g,x,ground,z);
  for(let tier=0;tier<4;tier++){
    const count=21-tier*3,rad=1-tier*.16;
    for(let i=0;i<count;i++){
      const a=(i+random()*.65)*2*Math.PI/count;
      const rock=new T.DodecahedronGeometry(1,0);
      rock.scale(.90+random()*1.35,.70+random()*1.45,.83+random()*1.3);
      rock.rotateX(random()*.45);rock.rotateY(a+random());
      let px=x+Math.sin(a)*9.25*rad;
      const pz=z+Math.cos(a)*6.35*rad;
      if(Math.abs(px-x)<3 && pz-z>3 && tier<2)px=x+Math.sign(px-x||1)*3.55;
      piece('stone',rock,px,ground+.54+tier*1.78+random()*.47,pz);
    }
  }
  // The grotto cut under the front of the rockery is framed by a short
  // stone vault. Its visible rear wall and blocked rear face coincide.
  const vault=new T.Shape();
  vault.moveTo(-2.75,0);vault.lineTo(-2.75,3.65);vault.lineTo(2.75,3.65);
  vault.lineTo(2.75,0);vault.lineTo(1.62,0);vault.lineTo(1.62,1.36);
  vault.absarc(0,1.36,1.62,0,Math.PI,false);vault.lineTo(-1.62,0);vault.closePath();
  piece('stone',new T.ExtrudeGeometry(vault,{depth:3.05,bevelEnabled:false,curveSegments:8}),x,ground,z+3.9);
  box('eave',x,ground+1.48,z+3.96,3.35,2.96,.14);
  box('stone',x,8.60,z,6.7,.49,6.5);
  for(const [dx,y,dz] of [[-4.1,6.7,-1.6],[4.6,5.8,1.4],[-6.1,4.9,2.4],[1.6,8.0,3.3],[6.5,3.4,-3.5]]){
    piece('pine',new T.IcosahedronGeometry(1,1).scale(.96,.35,.69),x+dx,y,z+dz);
  }
}

function cypresses({piece}){
  // A bent central leader and unequal layered foliage masses give each old
  // cypress its own silhouette at pedestrian height as well as from the gallery.
  const random=seeded(73);
  for(const [x,z,h] of trees){
    const angle=random()*2*Math.PI,lean=.11*h;
    const dx=Math.cos(angle)*lean,dz=Math.sin(angle)*lean;
    const root=[x,ground,z], knee=[x+dx*.34,h*.30,z+dz*.34];
    const fork=[x+dx,h*.61,z+dz],tip=[x+dx*.48,h*.94,z+dz*.48];
    stem(piece,'beamWood',root,knee,h*.066,h*.050,10);
    stem(piece,'beamWood',knee,fork,h*.050,h*.031,9);
    stem(piece,'beamWood',fork,tip,h*.031,.055,7);
    function crown(cx,cy,cz,w,height,d){
      const foliage=new T.IcosahedronGeometry(1,w<h*.15 ? 0 : 1);
      const pos=foliage.getAttribute('position');
      const phase=random()*5;
      for(let i=0;i<pos.count;i++){
        const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i);
        const r=1+.20*Math.sin(a*7+b*9+phase)*Math.cos(c*9-a*4);
        pos.setXYZ(i,a*r,b*(r+.13*Math.sin(c*6+phase)),c*r);
      }
      foliage.scale(w,height,d);foliage.rotateY(random()*Math.PI);
      piece(random()>.29?'pine':'tree',foliage,cx,cy,cz);
    }
    for(let branch=0;branch<5;branch++){
      const a=angle+branch*2.40,spread=h*(.24+.12*random())*(1-.09*branch);
      const start=[knee[0]+dx*.42,knee[1]+h*branch*.087,knee[2]+dz*.42];
      const end=[x+Math.cos(a)*spread,h*(.51+.085*branch),z+Math.sin(a)*spread];
      stem(piece,'beamWood',start,end,h*.022,.065,6);
      crown(...end,h*(.18+.06*random()),h*(.10+.04*random()),h*.19);
      for(const s of [-1,1]){
        const az=a+s*.87;
        const forkTip=[end[0]+Math.cos(az)*h*.17,end[1]+h*(.015+.07*random()),end[2]+Math.sin(az)*h*.19];
        stem(piece,'beamWood',end,forkTip,.078,.027,5);
        crown(...forkTip,h*.13,h*.09,h*.16);
      }
    }
    crown(...tip,h*.22,h*.17,h*.20);
  }
}

function gardenBeds({piece,box}){
  // Stone-edged, planted islands separated by transverse pebble paths. The
  // low kerbs sit below step height and leave the pavilion approaches open.
  const beds=[
    [-28,-387,17,5],[-34,-404.5,16,5],[-29,-439.5,21,5.2],[-78,-399.5,17,7],
    [-78,-426,18,8.2],[29,-387,17,5],[34,-404.8,16,5],[77,-398,18,8],[78,-429,17,8.2]
  ];
  const random=seeded(913);
  for(const [x,z,w,d] of beds){
    box('stone',x,.43,z,w,.15,d);
    box('lawn',x,.495,z,w-.56,.11,d-.56);
    for(let i=0;i<6;i++){
      const px=x+(random()-.5)*(w-2.3),pz=z+(random()-.5)*(d-2.2);
      const shrub=new T.IcosahedronGeometry(1,1);
      shrub.scale(.62+random()*.65,.27+random()*.21,.49+random()*.43);
      piece(i%3===0?'pine':'tree',shrub,px,.65,pz,random()*Math.PI);
    }
  }
  for(const sign of [-1,1]){
    box('brick',sign*77,.405,-412,2.85,.04,54);
    box('brick',sign*56.5,.408,-412,42,.04,2.6);
    box('slab',sign*20,.41,-413,2.7,.04,48);
    box('brick',sign*49.6,.403,-434,2.92,.04,11);
  }
  box('brick',0,.402,-443,159,.036,2.9);
}

export function addGarden(api){
  const {box}=api;
  // The transverse paths and side walks join all four garden pavilions and
  // leave the Qin'an terrace in the centre. Their surfaces lie on the lawn.
  for(const p of GARDEN_PAVILIONS){
    if(p.kind==='cross'){
      box('court',p.x*.5,.407,p.z,Math.abs(p.x),.042,3.3);
      box('court',p.x,.405,p.z-12,3.3,.042,25);
    }
    pavilion(api,p);
  }
  gardenBeds(api);
  rockery(api);
  cypresses(api);
}
