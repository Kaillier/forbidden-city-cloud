import * as T from 'three';
import { createGalleryCamera } from './gallery-camera';
import { createExhibitStage, setExhibitAppearance } from './exhibit-stage';
import { buildModel } from './model';
import { createWalk } from './walk';
import { setupWalkGuide } from './walk-guide';
import { makeDaySky } from './sky';
import { drawJinshuiMap, drawMoatMap, drawPrecinctMap } from './precinct-map';
import { CENTRAL_HALLS, GATE, REAR_PLATFORMS } from './layout';
import { THREE_HALL_TIERS } from './three-hall-terrace';
import { CORNER_TOWERS, GARDEN_PAVILIONS, INNER_WALLS, OUTER_GATES, OUTER_WALLS, WUMEN_WINGS } from './city-boundary';

const $ = id => document.getElementById(id);
const canvas=$('view'), stage=$('stage') || canvas.parentElement;
const status=$('status'), routeDialog=$('route-dialog');
const walkButton=$('walk-mode'), orbitButton=$('orbit-mode');
const scene=new T.Scene();
const camera=new T.OrthographicCamera(-650,650,500,-500,.5,7000);
const walkCamera=new T.PerspectiveCamera(59,1,.15,2300);
const walkFog=new T.FogExp2(0xd6d5c4,.0016);
const probe=new T.Vector3();
const params=new URLSearchParams(location.search);
let requestedId=params.get('id') || params.get('exhibit') || 'city';
let requestedMode=params.get('mode')==='walk'?'walk':'orbit';
let mode='orbit', ready=false, renderQueued=false, lastFrame=0;
let width=1,height=1,renderer,flatContext,software,sky,sun,ambient,model,exhibitStage,updateGuide;
const gallery=createGalleryCamera({stage,canvas,camera,requestFrame:schedule,onSelect:id=>{
  document.body.dataset.exhibit=id;
  window.dispatchEvent(new CustomEvent('atlas:selected',{detail:{id}}));
}});
const walk=createWalk({canvas,camera:walkCamera,onChange:state=>updateGuide?.(state),onEnter:enter,requestFrame:schedule});
updateGuide=setupWalkGuide({walk,canvas,enter});

function notifyParent(type,id){
  window.parent.postMessage({type,id},location.protocol==='file:'?'*':location.origin);
}
function focusView(){canvas.focus({preventScroll:true});}
function enter(id){
  if(!id || mode!=='walk' || walk.getState().suspended)return;
  walk.suspend();
  window.dispatchEvent(new CustomEvent('atlas:room',{detail:{id}}));
  if(window.parent!==window)notifyParent('palace:enter',id);
}
function resume(){
  if(mode==='walk' && !routeDialog.open){walk.resume();focusView();}
}
window.addEventListener('atlas:resume',resume);
window.addEventListener('atlas:room',()=>{gallery.interrupt();if(mode==='walk')walk.suspend();});
window.addEventListener('message',event=>{
  if(window.parent===window || event.source!==window.parent || (location.protocol!=='file:' && event.origin!==location.origin))return;
  if(event.data?.type==='palace:suspend'){gallery.interrupt();walk.suspend();}
  if(event.data?.type==='palace:resume')resume();
});
window.addEventListener('keydown',event=>{
  if(event.key==='Escape' && !document.querySelector('dialog[open]') && window.parent!==window){
    event.preventDefault();notifyParent('palace:close');
  }
});

function setMode(requested,id){
  mode=requested==='walk' && renderer?'walk':'orbit';
  const walking=mode==='walk';
  gallery.setActive(!walking);
  $('walk-hud').hidden=!walking; $('controls').hidden=walking; $('markers').hidden=walking;
  walkButton.disabled=!renderer;
  walkButton.setAttribute('aria-pressed',String(walking));orbitButton.setAttribute('aria-pressed',String(!walking));
  document.body.dataset.mode=mode;
  canvas.setAttribute('aria-label',walking
    ? '地面漫游。WASD 移动，左右方向键转向，Page Up 和 Page Down 抬头低头，E 进入实景。'
    : '宫城模型。拖动环绕与俯仰，滚轮或双指缩放。方向键转动或缩放，Page Up 和 Page Down 调整俯仰，Home 恢复全城。');
  if(walking && !sky){sky=makeDaySky();scene.add(sky);}
  if(sky)sky.visible=walking;
  if(exhibitStage)exhibitStage.visible=!walking;
  if(model)setExhibitAppearance(model,!walking);
  scene.fog=walking?walkFog:null;
  if(renderer) {
    const extent=walking?155:710;
    sun.shadow.normalBias=walking ? .10 : .20;
    sun.shadow.bias=walking?-.00006:-.00008;
    Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:walking?1050:2300});
    sun.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate=true;
    ambient.color.set(walking?0xfff9ee:0xedf0f2);ambient.groundColor.set(walking?0xb9b9ad:0xbdb5a5);
    if(!walking){sun.target.position.set(0,0,0);sun.position.set(-630,645,420);}
  }
  if(walking)walk.start(id==='city' ? 'taihe' : id);
  else walk.stop();
  lastFrame=0;
  resize();schedule();
}
window.addEventListener('atlas:focus',event=>{
  const id=event.detail?.id;if(!id)return;
  if(!ready){requestedId=id;requestedMode='orbit';return;}
  if(mode==='walk')setMode('orbit');
  gallery.focus(id);
});
window.addEventListener('atlas:walk',event=>{
  const id=event.detail?.id || gallery.selected;
  if(!ready){requestedId=id;requestedMode='walk';return;}
  setMode('walk',id);focusView();
});
walkButton.onclick=()=>window.dispatchEvent(new CustomEvent('atlas:walk',{detail:{id:gallery.selected}}));
orbitButton.onclick=()=>{if(ready){setMode('orbit');focusView();}};

function resize(){
  const rect=stage.getBoundingClientRect();
  width=rect.width;height=rect.height;
  if(width<=0 || height<=0)return;
  gallery.resize(width,height);
  walkCamera.aspect=width/height;walkCamera.updateProjectionMatrix();
  if(renderer)renderer.setSize(width,height,false);
  if(flatContext){
    const ratio=Math.min(devicePixelRatio||1,1.6);
    software.width=Math.max(1,Math.round(width*ratio));software.height=Math.max(1,Math.round(height*ratio));
    flatContext.setTransform(ratio,0,0,ratio,0,0);
  }
  schedule();
}
function schedule(){
  if(!renderQueued){renderQueued=true;requestAnimationFrame(draw);}
}
function screen(x,y,z) {
  probe.set(x,y,z).project(camera);
  return [(probe.x+1)*width*.5,(1-probe.y)*height*.5];
}
function draw(now){
  renderQueued=false;
  if(!ready || document.hidden || width<=0 || height<=0)return;
  const dt=lastFrame?Math.min((now-lastFrame)/1000,.08):1/60;
  lastFrame=now;
  if(mode==='walk' && renderer){
    walk.tick(dt);
    sky.position.copy(walkCamera.position);
    const pos=walkCamera.position;
    if(renderer.shadowMap.needsUpdate || Math.hypot(pos.x-sun.target.position.x,pos.z-sun.target.position.z)>58){
      sun.target.position.set(pos.x,0,pos.z);sun.position.set(pos.x-330,235,pos.z+360);renderer.shadowMap.needsUpdate=true;
    }
    renderer.render(scene,walkCamera);
  }else{
    gallery.tick(now,dt);
    if(renderer)renderer.render(scene,camera);
    else if(flatContext)drawPlan(flatContext);
  }
}

// Software plan for browsers that disable GPU acceleration. The same camera
// and geographic anchors keep drag, wheel, keyboard and palace selection live.
const flatGates = [...Object.entries(GATE).filter(([id])=>!Object.hasOwn(OUTER_GATES,id)).map(([,g])=>g), ...Object.values(OUTER_GATES)];
const flatWalls = [...OUTER_WALLS,...INNER_WALLS];
const flatPlatforms = Object.values(REAR_PLATFORMS);
const flatTiers = THREE_HALL_TIERS.map(t=>t.ring.map(([x,z])=>[x,t.height,z]));
const flatHalls = [
  ...CENTRAL_HALLS,
  ...flatGates.map(g=>({...g,eaveHeight:g.height ? g.height+7 : 9,roofRise:6})),
  ...GARDEN_PAVILIONS.map(p=>({...p,width:p.size,depth:p.size,baseY:p.baseHeight,eaveHeight:p.height,roofRise:4})),
  ...CORNER_TOWERS.map(p=>({...p,eaveHeight:p.height*.64,roofRise:p.height*.36})),
  ...WUMEN_WINGS.flatMap(wing=>wing.pavilionZ.map(z=>({x:wing.x,z,width:15,depth:15,baseY:wing.deck,eaveHeight:5,roofRise:4})))
];
const flatView = new T.Vector3();

function drawPlan(ctx){
  ctx.clearRect(0,0,width,height);
  const view=camera.getWorldDirection(flatView);
  function polygon(c,points) {
    ctx.fillStyle=c;ctx.beginPath();
    points.forEach(([x,y,z],i)=>{const [px,py]=screen(x,y,z);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);});
    ctx.closePath();ctx.fill();
  }
  function rect(c,x,y,z,w,d){
    polygon(c,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]]);
  }
  rect('#47493e',0,-18,-4,892,1094);
  rect('#a19269',0,-12,-4,891,1093);
  rect('#b1b598',0,0,-4,878,1080);
  rect('#d7c9b5',0,.5,-3,697,898);
  rect('#aab28b',0,.8,-414,215,72);
  // Orthographic projection is affine on a horizontal plane. Reuse the same
  // world-coordinate canvas paths while rotating, zooming and panning the map.
  const origin=screen(0,1,0), east=screen(1,1,0), south=screen(0,1,1);
  ctx.save();
  ctx.transform(east[0]-origin[0],east[1]-origin[1],south[0]-origin[0],south[1]-origin[1],origin[0],origin[1]);
  drawMoatMap(ctx);
  drawPrecinctMap(ctx);
  ctx.fillStyle='#eee2cc';ctx.fillRect(-6,-442,12,884);
  drawJinshuiMap(ctx);
  ctx.restore();
  for(const [i,ring] of flatTiers.entries())polygon(['#ccbea6','#ddd0b8','#e9dfca'][i],ring);
  for(const p of flatPlatforms)
    rect('#e1d4bd',(p.minX+p.maxX)/2,p.height,(p.minZ+p.maxZ)/2,p.maxX-p.minX,p.maxZ-p.minZ);
  for(const wing of WUMEN_WINGS)rect('#a65e45',wing.x,wing.deck,wing.z,wing.width,wing.depth);
  for(const w of flatWalls)rect('#a46550',w.x,w.height,w.z,w.width+.5,w.depth+.5);
  flatHalls.sort((a,b)=>view.x*(b.x-a.x)+view.z*(b.z-a.z));
  for(const h of flatHalls) {
    const {x,z,width:w,depth:d}=h;
    const base=h.baseY||0,y=h.eaveHeight+base, halfW=w/2,halfD=d/2;
    const c=Math.cos(h.rotation||0),s=Math.sin(h.rotation||0);
    const point=(u,up,v)=>[x+u*c+v*s,up,z-u*s+v*c];
    const faceZ=view.x*s+view.z*c<0?halfD:-halfD,faceX=view.x*c-view.z*s<0?halfW:-halfW;
    polygon('#9b5947',[point(-halfW,base,faceZ),point(halfW,base,faceZ),point(halfW,y,faceZ),point(-halfW,y,faceZ)]);
    polygon('#804837',[point(faceX,base,-halfD),point(faceX,base,halfD),point(faceX,y,halfD),point(faceX,y,-halfD)]);
    const r=Math.max(0,(w-d)*.5),top=y+(h.roofRise||4);
    for(const side of [-1,1]) {
      const zz=side*halfD,xx=side*halfW;
      polygon(side>0?'#d8a652':'#bf904b',[point(-halfW,y,zz),point(halfW,y,zz),point(r,top,0),point(-r,top,0)]);
      polygon(side>0?'#b38549':'#e2b86f',[point(xx,y,-halfD),point(xx,y,halfD),point(side*r,top,0)]);
    }
  }
}
function fallback(){
  // A second canvas preserves both the established WebGL context and its input surface.
  software=$('software');
  if(!software){
    software=document.createElement('canvas');software.id='software';software.setAttribute('aria-hidden','true');
    Object.assign(software.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
    canvas.before(software);
  }
  flatContext=software.getContext('2d');renderer=null;
  document.body.dataset.renderer='canvas';
  if($('graphics-notice'))$('graphics-notice').hidden=false;
  canvas.style.background='transparent';canvas.style.opacity='0';
}
function init(){
  try {
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    ambient=new T.HemisphereLight(0xfff9ee,0xb9b9ad,1.5);scene.add(ambient);
    sun=new T.DirectionalLight(0xffefcc,1.85);
    sun.position.set(-630,645,420);sun.castShadow=true;const shadowSize=renderer.capabilities.maxTextureSize>=2048 && stage.clientWidth>650 ? 2048 : 1024;
    sun.shadow.mapSize.set(shadowSize,shadowSize);
    Object.assign(sun.shadow.camera,{left:-690,right:690,top:710,bottom:-710,near:1,far:2300});
    sun.shadow.normalBias=.85;sun.shadow.bias=-.0005;scene.add(sun,sun.target);
    model=buildModel(schedule);scene.add(model.group);exhibitStage=createExhibitStage();scene.add(exhibitStage);
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      if(routeDialog.open)routeDialog.close();
      fallback();setMode('orbit');gallery.focus(gallery.selected,false);
    },{once:true});
  }catch(error){console.warn('三维视图已切换为简化鸟瞰。',error);fallback();}
  ready=true;
  resize();
  if(!gallery.focus(requestedId,false))gallery.focus('city',false);
  setMode(requestedMode,gallery.selected);
  if(requestedMode==='walk' && renderer)focusView();
  status.hidden=true;
  if($('mode-switch'))$('mode-switch').hidden=false;
  document.body.dataset.ready='true';
  document.body.dataset.renderer=renderer?'webgl':'canvas';
  if(window.parent!==window)notifyParent('palace:ready');
}
new ResizeObserver(resize).observe(stage);
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastFrame=0;schedule();}});
requestAnimationFrame(init);
