import * as T from 'three';

// Reduced four-slope loft from watsonbkeel/forbidden-city-3d's RoofBuilder.js.
// Every roof face, hip ornament, rafter end and eave board shares its contour.
const mix = T.MathUtils.lerp;
const gableStart = .5;
const beastTemplate = ridgeAnimal();

function surface(rows, columns, sample) {
  const vertices=[], uvs=[], indices=[];
  for(let j=0;j<=rows;j++) for(let i=0;i<=columns;i++) {
    const {point,uv}=sample(j/rows,i/columns);
    vertices.push(point.x,point.y,point.z);uvs.push(...uv);
    if(i && j) {
      const d=j*(columns+1)+i, c=d-1, b=d-columns-1, a=b-1;
      indices.push(a,b,c,b,d,c);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

function tube(points,radius) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(4,points.length*2),radius,7,false);
}

function ridgeEnd(height,sign) {
  const s=new T.Shape();
  s.moveTo(-.47,0);s.lineTo(.30,0);s.lineTo(.40,.50);
  s.quadraticCurveTo(.57,.90,.32,1.0);s.quadraticCurveTo(.06,1.07,.015,.85);
  s.quadraticCurveTo(-.035,.68,.16,.72);s.lineTo(-.17,.57);s.lineTo(-.26,.44);
  s.lineTo(-.54,.32);s.lineTo(-.34,.23);s.lineTo(-.50,.10);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:.30,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,curveSegments:5});
  return g.translate(0,0,-.15).scale(sign*height,height,height);
}

function ridgeAnimal() {
  // A seated silhouette with an upturned head and tail. Fine carving is below the scale of this model.
  const s=new T.Shape();
  s.moveTo(-.26,0);s.lineTo(.27,0);s.lineTo(.20,.11);s.lineTo(.28,.40);
  s.lineTo(.38,.43);s.lineTo(.33,.53);s.lineTo(.21,.52);s.lineTo(.17,.61);
  s.lineTo(.10,.49);s.lineTo(.02,.30);s.lineTo(-.14,.31);s.lineTo(-.26,.35);
  s.lineTo(-.32,.45);s.lineTo(-.35,.37);s.lineTo(-.31,.22);s.lineTo(-.20,.16);s.closePath();
  return new T.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false}).translate(0,0,-.08);
}

function eaveEnds(emit,edgePoint,face,length) {
  const positions=[], uv=[], indices=[];
  const count=Math.max(4,Math.round(length/.39)), sides=6;
  const nx=[0,1,0,-1][face], nz=[-1,0,1,0][face];
  for(let i=0;i<count;i++) {
    const p=edgePoint((i+.5)/count), start=positions.length/3;
    const radius=Math.min(.147,length/count*.37);
    positions.push(p.x+nx*.064,p.y-.115,p.z+nz*.064);uv.push(.5,.5);
    for(let k=0;k<sides;k++) {
      const angle=2*Math.PI*k/sides, a=Math.cos(angle)*radius, b=Math.sin(angle)*radius;
      positions.push(p.x-nz*a+nx*.041,p.y-.115+b,p.z+nx*a+nz*.041);
      uv.push(.5+.5*Math.cos(angle),.5+.5*Math.sin(angle));
      indices.push(start,start+1+k,start+1+(k+1)%sides);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();emit('bright',g);
}

export function palaceRoof({width,depth,rise,shape,neck,beasts=0}, emit) {
  const ex=width/2, ez=depth/2;
  const ridge=shape==='pyramid' ? 0 : Math.max(.08*ex,ex-ez);
  const isGable=shape==='xieshan' && !neck;
  const gableX=mix(ridge,ex,gableStart);
  const halfAt=t=>{
    if(neck)return [mix(neck[0]/2,ex,t),mix(neck[1]/2,ez,t)];
    const hx=mix(ridge,ex,t);
    return [isGable?Math.max(gableX,hx):hx,ez*t];
  };
  const coefficient=neck ? .55 : shape==='pyramid' ? .36 : .48;
  const level=t=>rise*(1-t)*(coefficient+(1-coefficient)*(1-t));
  const lift=Math.min(1.12,depth*.028);
  function point(face,t,s) {
    const [hx,hz]=halfAt(t);
    const x=[mix(-hx,hx,s),hx,mix(hx,-hx,s),-hx][face];
    const z=[-hz,mix(-hz,hz,s),hz,mix(hz,-hz,s)][face];
    const cornerDistance=Math.min(s,1-s)*(face%2 ? 2*hz : 2*hx);
    const wing=Math.pow(Math.max(0,1-cornerDistance/(Math.min(ex,ez)*.52)),2)
      * Math.pow(Math.max(0,(t-.59)/.41),1.6);
    return new T.Vector3(x+Math.sign(x)*wing*lift*.45,level(t)+wing*lift,z+Math.sign(z)*wing*lift*.45);
  }
  for(let face=0;face<4;face++) {
    const end=face%2===1, start=isGable&&end ? gableStart : 0;
    const length=end?depth:width, run=end?ex-halfAt(0)[0]:ez-halfAt(0)[1];
    const columns=Math.max(14,Math.ceil(length/2.4));
    function slope(a,b) {
      const t=mix(start,1,a), p=point(face,t,b);
      const u=end?p.z:p.x, v=(1-t)*Math.hypot(run,rise);
      return {point:p,uv:[u/3.2,v/3.2]};
    }
    emit('tile',surface(neck?7:16,columns,slope));
    // Standing at the column line, the underside and the end-tile band remain visible in silhouette.
    emit('brackets',surface(1,columns,(a,b)=>{
      const p=point(face,1,b);
      p.y+=.025-a*.33;
      return {point:p,uv:[b*length/2.2,.99-.15*a]};
    }));
    emit('soffit',surface(1,columns,(a,b)=>{
      const p=point(face,1-.145*a,b);p.y-=.31+.16*a;
      return {point:p,uv:[b*length,a]};
    }));
    eaveEnds(emit,b=>point(face,1,b),face,length);
    const pts=Array.from({length:17},(_,i)=>point(face,i/16,0).add(new T.Vector3(0,.15,0)));
    const radius=Math.max(.14,Math.min(.33,depth*.009));
    emit('goldTrim',tube(pts,radius*1.28));
    const path=new T.CatmullRomCurve3(pts);
    emit('bright',tube(pts.map(p=>p.clone().add(new T.Vector3(0,radius*.62,0))),radius*.84));
    if(beasts) {
      const length=path.getLength(), stride=Math.min(.68,length*.78/(beasts+1)), size=stride*.94;
      for(let j=0;j<=beasts;j++) {
        const t=1-(.50+j)*stride/length, p=path.getPointAt(t), dir=path.getTangentAt(t);
        const ornament=j===0 ? new T.ConeGeometry(size*.24,size*.94,6).translate(0,size*.47,0)
          : beastTemplate.clone().scale(size,size,size);
        ornament.rotateY(-Math.atan2(dir.z,dir.x));ornament.translate(p.x,p.y+radius*1.12,p.z);
        emit('bright',ornament);
      }
    }
  }
  if(neck) {
    // Collar of tiles where the four shed slopes turn up against the upper storey.
    for(const s of [-1,1]){
      emit('bright',new T.BoxGeometry(neck[0]+.46,.24,.40).translate(0,rise,s*neck[1]/2));
      emit('bright',new T.BoxGeometry(.4,.24,neck[1]+.45).translate(s*neck[0]/2,rise,0));
    }
    return;
  }
  if(shape==='pyramid') {
    const h=Math.min(2.25,rise*.24);
    const profile=[[0,0],[.47,0],[.50,.09],[.32,.18],[.44,.34],[.43,.50],[.22,.63],[.29,.74],[.22,.89],[.07,1.01],[.035,1.14],[0,1.16]];
    emit('bright',new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r*h,y*h)),16).translate(0,rise,0));
    return;
  }
  if(isGable) {
    // Nine-ridge roof: the end slopes stop halfway up at a recessed vertical gable.
    for(const s of [-1,1]){
      const baseY=level(gableStart), gableDepth=ez*gableStart;
      emit('column',surface(1,22,(a,b)=>{
        const z=(b*2-1)*gableDepth, y=mix(baseY,level(Math.abs(z)/ez),a);
        return {point:new T.Vector3(s*(gableX-.10),y,z),uv:[b,a]};
      }));
      const rake=Array.from({length:21},(_,i)=>{
        const z=(i/10-1)*gableDepth;
        return new T.Vector3(s*(gableX+.04),level(Math.abs(z)/ez),z);
      });
      emit('goldTrim',tube(rake,.19));
      emit('bright',new T.BoxGeometry(.46,.28,gableDepth*2+.35).translate(s*gableX,baseY+.03,0));
      // Narrow timber battens pick up the light on the boarded gable face.
      for(let i=-6;i<=6;i++){
        const z=i*gableDepth/7, h=level(Math.abs(z)/ez)-baseY;
        emit('beamWood',new T.BoxGeometry(.14,h,.16).translate(s*(gableX-.035),baseY+h/2,z));
      }
    }
  }
  const rx=isGable ? gableX : ridge, r=Math.min(.37,depth*.009);
  emit('goldTrim',new T.BoxGeometry(2*rx+r,2.35*r,2.2*r).translate(0,rise+.8*r,0));
  emit('bright',new T.CylinderGeometry(r*.88,r*.88,rx*2+.32,10).rotateZ(Math.PI/2).translate(0,rise+r*2.08,0));
  for(const s of [-1,1]){
    const h=Math.min(2.64,Math.max(1.24,rise*.235));
    emit('bright',ridgeEnd(h,s).translate(s*(rx-h*.11),rise,0));
  }
}
