import * as T from 'three';
import { inscriptionUV } from './surfaces';
import { palaceRoof } from './hall-roof';

// All panels and mouldings go through the same geometry batches as the city.
export function palaceDetails({box, piece, roof}) {
  function panel(material,x,y,z,w,h,rotation=0,repeat=1,windowLattice=false) {
    const g=new T.PlaneGeometry(w,h);
    const uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++) {
      const v=uv.getY(i);
      uv.setXY(i,uv.getX(i)*repeat,material==='beam' ? .27+.23*v : windowLattice ? .34+.62*v : v);
    }
    piece(material,g,x,y,z,rotation);
  }

  function band(material,x,y,z,w,d,h,module) {
    for(const face of [-1,1]) {
      panel(material,x,y,z+face*d/2,w,h,face>0?0:Math.PI,Math.max(1,Math.round(w/module)));
      panel(material,x+face*w/2,y,z,d,h,face*Math.PI/2,Math.max(1,Math.round(d/module)));
    }
  }

  function sign(name,x,y,z,w,h) {
    const g=new T.PlaneGeometry(w,h);
    inscriptionUV(g,name);
    box('pitch',x,y,z-.09,w+.08,h+.08,.22);
    piece('inscription',g,x,y,z+.04);
  }

  function post(x,z,floor,h,radius) {
    const base=.45;
    piece('marble',new T.CylinderGeometry(radius*1.24,radius*1.48,base,12),x,floor+base/2,z);
    piece('column',new T.CylinderGeometry(radius*.87,radius,h-base,14),x,floor+base+(h-base)/2,z);
    piece('goldTrim',new T.CylinderGeometry(radius*1.03,radius*1.06,.13,14),x,floor+base+.12,z);
  }

  function bracketRow(x,y,z,w,d,bays) {
    for(const face of [-1,1])for(let i=0;i<=bays*2;i++){
      const px=x-w/2+i*w/(bays*2), pz=z+face*d/2;
      box('teal',px,y-.77,pz,.49,.36,.74);
      box('blue',px,y-.50,pz+face*.16,.56,.26,1.15);
      box('teal',px,y-.30,pz+face*.34,1.13,.24,.92);
      box('goldTrim',px,y-.18,pz+face*.62,.53,.12,.67);
    }
  }

  // Relative bay widths follow the measured Taihe grid and the registered Qianqing
  // and Baohe frontages. They are scaled to this atlas's existing hall envelopes.
  const bayWidths={
    taihedian:[3.60,5.56,5.55,5.56,5.55,8.47,5.56,5.55,5.55,5.56,3.59],
    qianqinggong:[5,5,5,4.75,6.5,4.75,5,5,5],
    baohedian:[4.95,5.20,5.55,5.50,7.3,5.50,5.55,5.20,4.95]
  };
  const beastCounts={taihedian:10,baohedian:9,qianqinggong:9,zhonghedian:7,kunninggong:7};

  function hall(def) {
    const {x,z,width:w,depth:d,eaveHeight:h,roofRise:rise,roof:shape,bays}=def;
    const floor=def.baseY+def.baseHeight;
    const lower=def.doubleEave ? def.lowerEaveHeight : h;
    const lowerY=floor+lower, upperY=floor+h-(h-lower)*.26;
    const columnW=w*.91, columnD=d*.88, wallD=d*.70;
    const widths=bayWidths[def.id] || Array(bays).fill(1);
    const total=widths.reduce((a,b)=>a+b,0), stations=[-columnW/2];
    for(const span of widths)stations.push(stations[stations.length-1]+columnW*span/total);
    const principal=Boolean(bayWidths[def.id]);
    const frontSteps=principal ? [-.31,0,.31] : [0];
    box('slab',x,def.baseY+def.baseHeight/2,z,w+3.8,def.baseHeight,d+.65);
    band('pedestal',x,def.baseY+def.baseHeight*.47,z,w+3.83,d+.69,def.baseHeight*.86,3.5);
    for(const offset of frontSteps){
      for(let i=0;i<4;i++){
        const step=def.baseHeight*(i+1)/4;
        box('slab',x+offset*w,def.baseY+step/2,z+d/2+1.56-.34*i,
          offset===0 ? w*.16 : w*.10,step,.35);
      }
    }

    // The dark inner mass sits behind the working line of doors. Folded leaves,
    // solid end walls and a wraparound colonnade make the verandah read in depth.
    const endWallX=columnW/2-Math.min(2.0,columnW/bays*.32);
    box('pitch',x,floor+lower*.44,z,2*endWallX-.2,lower*.88,d*.52);
    for(const side of [-1,1])
      box('plaster',x+side*endWallX,floor+lower*.45,z,.52,lower*.90,wallD);
    for(const face of [-1,1]) {
      const wallZ=z+face*wallD/2, colZ=z+face*columnD/2;
      const paneH=lower*.70, sill=floor+.24;
      for(let i=0;i<bays;i++) {
        const bay=stations[i+1]-stations[i],px=x+(stations[i+1]+stations[i])*.5;
        const midDistance=Math.abs(i-(bays-1)/2);
        const open=face===1 && principal && midDistance<=1;
        const endPassage=def.id==='qianqinggong' && (i===0 || i===bays-1);
        if(endPassage)continue;
        if(open){
          // Two partly folded pairs frame the dark inner chamber.
          for(const s of [-1,1]){
            const leafW=bay*.27;
            const angle=-s*.72;
            panel('lattice',px+s*(bay*.45-leafW*.31),sill+paneH/2,wallZ-.23,leafW,paneH,angle,.50);
            box('beamWood',px+s*(bay*.5-.13),sill+paneH/2,wallZ,.24,paneH,.34);
          }
        }else{
          const window=principal && midDistance>=2 && (def.id!=='baohedian' || midDistance>=3);
          const dado=window ? paneH*.23 : 0;
          if(dado)box('soffit',px,sill+dado/2,wallZ,bay-.12,dado,.4);
          box('soffit',px,sill+(dado+paneH)/2,wallZ,bay-.10,paneH-dado,.31);
          panel('lattice',px,sill+(paneH+dado)/2,wallZ+face*.175,bay*.91,paneH-dado,face>0?0:Math.PI,1,window);
        }
        box('beamWood',px,sill+paneH+.22,wallZ,bay+.02,.50,.42);
      }
      if(face===1 && principal)for(const i of [(bays-1)/2-1,(bays-1)/2+2])
        post(x+stations[i],z+d*.282,floor,lower-.65,.43);
      for(const dx of stations)post(x+dx,colZ,floor,lower-.62,Math.min(.64,columnW/bays*.102));
    }
    const depthBays=def.id==='taihedian'?5:4;
    for(const side of [-1,1]) for(let i=1;i<depthBays;i++)
      post(x+side*columnW/2,z-columnD/2+i*columnD/depthBays,floor,lower-.62,Math.min(.64,columnW/bays*.102));

    const bay=columnW/bays, frameW=columnW+1.7, frameD=columnD+1.7;
    box('beamWood',x,lowerY-.75,z,frameW,1.35,frameD);
    band('beam',x,lowerY-1.02,z,frameW+.04,frameD+.04,.89,bay);
    band('brackets',x,lowerY-.30,z,frameW+.63,frameD+.63,.63,2.9);
    bracketRow(x,lowerY-.05,z,columnW,frameD,bays);
    const roofAt=(y,spec)=>palaceRoof({...spec,beasts:beastCounts[def.id]},(key,g)=>piece(key,g,x,y,z));
    const lowerW=w+5.4, lowerD=d+5.4;
    if(def.doubleEave) {
      const inset=Math.max(1.9,d*.111);
      const upperW=lowerW-2*inset, upperD=lowerD-2*inset;
      const drumW=upperW-Math.max(3.0,d*.135), drumD=upperD-Math.max(3.0,d*.135);
      const gap=upperY-lowerY, skirtRise=gap*.55, upperBandH=Math.min(1.25,gap*.24);
      roofAt(lowerY,{width:lowerW,depth:lowerD,rise:skirtRise,shape,neck:[drumW,drumD]});
      box('beamWood',x,(lowerY+upperY)/2,z,drumW,upperY-lowerY,drumD);
      band('beam',x,upperY-upperBandH/2-.71,z,drumW+.04,drumD+.04,upperBandH,bay);
      for(const face of [-1,1])for(const dx of stations)
        box('column',x+dx*drumW/columnW,upperY-gap*.25,z+face*drumD/2,.36,gap*.5,.27);
      box('beamWood',x,upperY-.38,z,drumW+.85,.71,drumD+.85);
      band('brackets',x,upperY-.32,z,drumW+1.03,drumD+1.03,.71,2.8);
      bracketRow(x,upperY+.05,z,drumW,drumD+.6,bays);
      roofAt(upperY,{width:upperW,depth:upperD,rise:rise+floor+h-upperY,shape});
      const signH=Math.min(2.55,gap*.44);
      sign(def.plaque,x,upperY-.36-signH/2,z+drumD/2+.65,signH*.71,signH);
    }else{
      roofAt(lowerY,{width:w+3.4,depth:d+3.4,rise,shape});
      sign(def.plaque,x,lowerY-1.48,z+frameD/2+.24,1.46,2.12);
    }
  }

  function gate(name,g,large) {
    const {x=0,z,width:w,depth:d}=g;
    const h=g.height || 7.4, opening=7;
    if(large) {
      for(const face of [-1,1]) {
        const wing=(w-opening)/2;
        box('plaster',x+face*(wing+opening)/2,h/2,z,wing,h,d);
        box('slab',x+face*(wing+opening)/2,.52,z,wing+.05,1.04,d+.12);
      }
      box('plaster',x,(h+6.1)/2,z,opening,h-6.1,d);
      box('slab',x,h+.21,z,w+1,.5,d+.65);
      const hallW=w*.78, hallD=d*.57;
      box('plaster',x,h+3.6,z,hallW*.92,7.2,hallD*.82);
      band('lattice',x,h+2.8,z,hallW*.92+.03,hallD*.82+.03,4.25,5.4);
      band('beam',x,h+6.6,z,hallW*.93,hallD*.83,1.12,5);
      roof(x,h+7.3,z,hallW+3,hallD+3,4.3,'hip',0,true);
      box('beamWood',x,h+8.4,z,hallW*.82,4.6,hallD*.73);
      band('brackets',x,h+10.4,z,hallW*.82+.06,hallD*.73+.06,.75,2.9);
      roof(x,h+10.8,z,hallW,hallD,6.8,'hip',0,true);
      sign(name,x,h*.74,z+d/2+.18,1.62,2.3);
      return;
    }
    const center=w*.5, floor=(g.platform || 1);
    const wing=(w-opening)/2;
    for(const face of [-1,1]){
      const px=x+face*(wing+opening)/2;
      box('slab',px,floor/2,z,wing,floor,d);
      box('plaster',px,floor+3.1,z,wing,6.2,d*.73);
      for(const side of [-1,1]){
        panel('lattice',px,floor+2.6,z+side*(d*.365+.025),wing*.88,4.8,side>0?0:Math.PI,Math.max(1,Math.round(wing/5.2)));
        post(x+face*(center-.7),z+side*d*.46,floor,6,.46);
        post(x+face*(opening/2+.45),z+side*d*.46,floor,6,.46);
      }
    }
    const lower=floor+6.3, upper=lower+3.7;
    box('beamWood',x,lower-.42,z,w,1.1,d*.92);
    band('beam',x,lower-.45,z,w+.04,d*.92+.04,.85,5.2);
    roof(x,lower+.2,z,w+4,d+4,3.7,'xieshan',0,true);
    box('beamWood',x,lower+1.6,z,w*.82,4,d*.73);
    band('brackets',x,upper-.42,z,w*.82+.04,d*.73+.04,.8,2.7);
    roof(x,upper,z,w+.3,d,5.1,'xieshan',0,true);
    sign(name,x,lower-.58,z+d*.46+.18,1.48,2.1);
  }

  function steps(x,width,lowZ,highZ,lowY,highY,count) {
    const dz=(highZ-lowZ)/count, dh=(highY-lowY)/count;
    for(let i=0;i<count;i++){
      const h=(i+1)*dh;
      box('slab',x,lowY+h/2,lowZ+(i+.5)*dz,width,h,Math.abs(dz)+.04);
    }
    const run=highZ-lowZ, rise=highY-lowY, carvingWidth=Math.min(3.8,width*.22);
    const g=new T.PlaneGeometry(carvingWidth,Math.hypot(run,rise));
    g.rotateX(Math.atan2(run,rise));
    piece('carving',g,x,(lowY+highY)/2+dh+.035,(lowZ+highZ)/2);
    for(const side of [-1,1]){
      // Slim cheek stones border the central carved slab; the outer flights carry full rails.
      slopedStone(x+side*carvingWidth/2,lowZ,highZ,lowY+dh,highY+dh,.19,.18);
      const edge=x+side*(width/2-.25), spans=Math.max(3,Math.round(Math.hypot(run,rise)/3.05));
      for(let i=0;i<=spans;i++){
        const t=i/spans, z=lowZ+t*run, y=lowY+t*rise+dh*.62;
        newel(edge,y,z);
        if(i===0)continue;
        const prev=(i-1)/spans, prevZ=lowZ+prev*run, prevY=lowY+prev*rise+dh*.62;
        slopedStone(edge,prevZ,z,prevY+.90,y+.90,.20,.17);
        slopedStone(edge,prevZ,z,prevY+.39,y+.39,.17,.49);
      }
    }
  }

  function slopedStone(x,z0,z1,y0,y1,w,h){
    const dz=z1-z0, dy=y1-y0;
    const geo=new T.BoxGeometry(w,h,Math.hypot(dz,dy));
    geo.rotateX(-Math.atan2(dy,dz));
    piece('marble',geo,x,(y1+y0)/2,(z1+z0)/2);
  }

  const headProfile=[[.13,0],[.21,.04],[.18,.12],[.14,.15],[.20,.21],[.17,.30],[.07,.37],[0,.40]];
  const newelHead=new T.LatheGeometry(headProfile.map(([r,h])=>new T.Vector2(r,h)),7);
  function newel(x,y,z){
    box('marble',x,y+.54,z,.32,1.08,.32);
    box('marble',x,y+.12,z,.42,.21,.42);
    piece('marble',newelHead.clone(),x,y+1.04,z);
  }

  function rail(x1,z1,x2,z2,y) {
    const dx=x2-x1,dz=z2-z1, length=Math.hypot(dx,dz), angle=-Math.atan2(dz,dx);
    const units=Math.max(1,Math.round(length/3.45));
    panel('railing',(x1+x2)/2,y+.59,(z1+z2)/2,length,1.15,angle,units);
    box('marble',(x1+x2)/2,y+.91,(z1+z2)/2,length,.16,.20,angle);
    box('marble',(x1+x2)/2,y+.115,(z1+z2)/2,length,.21,.37,angle);
    for(let i=0;i<units;i++)newel(x1+dx*i/units,y,z1+dz*i/units);
  }

  function sideFlight(f) {
    const dx=f.xEdge-f.xToe,dy=f.highY-f.lowY;
    for(let i=0;i<f.treads;i++){
      const rise=dy*(i+1)/f.treads;
      box('slab',f.xToe+dx*(i+.5)/f.treads,f.lowY+rise/2,f.z,Math.abs(dx)/f.treads,rise,f.width);
    }
    for(const side of [-1,1]) {
      const z=f.z+side*(f.width/2-.10);
      for(let i=0;i<=2;i++)newel(f.xToe+dx*i/2,f.lowY+dy*i/2,z);
      for(const [h,thickness] of [[.90,.17],[.39,.47]]){
        const g=new T.BoxGeometry(Math.hypot(dx,dy),thickness,.17);
        g.rotateZ(Math.atan2(dy,dx));piece('marble',g,(f.xEdge+f.xToe)/2,(f.highY+f.lowY)/2+h,z);
      }
    }
  }

  function threeHallTier(tier) {
    const h=tier.height, bandHeight=1.34;
    for(const {minX,maxX,minZ,maxZ} of tier.sections)
      box('slab',(minX+maxX)/2,(h+tier.lowY)/2,(minZ+maxZ)/2,maxX-minX,h-tier.lowY,maxZ-minZ);
    // The carved stone band only follows exposed edges. Nothing spans the
    // interior seams where the three differently sized court slabs meet.
    tier.ring.forEach(([x1,z1],i)=>{
      const [x2,z2]=tier.ring[(i+1)%tier.ring.length];
      const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
      panel('pedestal',(x1+x2)/2-.022*dz/length,h-bandHeight/2-.10,
        (z1+z2)/2+.022*dx/length,length,bandHeight,-Math.atan2(dz,dx),length/3.5);
    });
    const starts=new Set(tier.rails.map(([x,z])=>x+','+z));
    for(const [x1,z1,x2,z2] of tier.rails) {
      rail(x1,z1,x2,z2,h);
      if(!starts.has(x2+','+z2))newel(x2,h,z2);
    }
    for(const flight of tier.sideFlights)sideFlight(flight);
  }

  function terrace(t) {
    const {minX:a,maxX:b,minZ:n,maxZ:s,height:h}=t;
    box('slab',(a+b)/2,h/2,(n+s)/2,b-a,h,s-n);
    const borderH=Math.min(1.1,h*.7);
    band('pedestal',(a+b)/2,h-borderH/2-.10,(n+s)/2,b-a+.035,s-n+.035,borderH,3.5);
    const frontGap=8.1, rearGap=8.1;
    for(const sign of [-1,1]){
      const sideX=sign<0?a+.24:b-.24;
      if (Math.abs(sideX)>frontGap+.5) rail(sideX,s-.22,sign*frontGap,s-.22,h);
      if (Math.abs(sideX)>rearGap+.5) rail(sideX,n+.22,sign*rearGap,n+.22,h);
      rail(sideX,n+.22,sideX,s-.22,h);
    }
  }

  return {hall,gate,terrace,threeHallTier,steps};
}
