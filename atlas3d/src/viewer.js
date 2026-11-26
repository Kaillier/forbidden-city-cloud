import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildModel } from './model';
import sidePlan from './side-buildings.json';
import { CENTRAL_HALLS, GATE, SIDE_COURTYARDS, SPECIAL_COURTYARDS, WALLS, WORLD, courtyardMainHall, courtyardSideHall } from './layout';

const canvas=document.querySelector('canvas');
const status=document.querySelector('#status');
const controlsPane=document.querySelector('#controls');
const markerButtons=[...document.querySelectorAll('.marker')];
const camera=new T.OrthographicCamera(-650,650,500,-500,.5,7000);
const scene=new T.Scene();
let width=0,height=0,renderer,flatContext,model,renderQueued=false;
const probe=new T.Vector3();
const markers=['taihe','qianqing'].map((id,i)=>{
  const def=CENTRAL_HALLS.find(h=>h.id===(i?'qianqinggong':'taihedian'));
  return {id,button:markerButtons.find(b=>b.dataset.id===id),anchor:new T.Vector3(def.x,def.baseY+def.eaveHeight+def.roofRise+2,def.z)};
});
const orbit=new OrbitControls(camera,canvas);
orbit.enableDamping=false;orbit.enablePan=true;orbit.screenSpacePanning=false;
orbit.minPolarAngle=.025;orbit.maxPolarAngle=Math.PI*.37;orbit.minZoom=.66;orbit.maxZoom=5;
orbit.rotateSpeed=.70;orbit.zoomSpeed=.8;orbit.panSpeed=.8;
const preferredAngle=.25;

function reset() {
  orbit.target.set(0,0,-4);camera.position.set(480,1370,1810);
  camera.zoom=1;camera.updateProjectionMatrix();orbit.update();schedule();
}
function resize() {
  width=window.innerWidth;height=window.innerHeight;
  const aspect=width/Math.max(1,height);
  // Dimensions include the moat and all four corner towers.
  const halfH=Math.max(447,585/aspect);
  camera.left=-halfH*aspect;camera.right=halfH*aspect;camera.top=halfH;camera.bottom=-halfH;
  camera.updateProjectionMatrix();
  if(renderer)renderer.setSize(width,height,false);
  else {
    const ratio=Math.min(window.devicePixelRatio||1,1.6);
    canvas.width=Math.ceil(width*ratio);canvas.height=Math.ceil(height*ratio);
    flatContext?.setTransform(ratio,0,0,ratio,0,0);
  }
  schedule();
}
function schedule(){
  if(!renderQueued) {renderQueued=true;requestAnimationFrame(draw);}
}
function screen(x,y,z) {
  probe.set(x,y,z).project(camera);
  return [(probe.x+1)*width*.5,(1-probe.y)*height*.5];
}
function draw(){
  renderQueued=false;camera.updateMatrixWorld();
  if(renderer)renderer.render(scene,camera);
  else if(flatContext)drawPlan(flatContext);
  for(const {button,anchor} of markers){
    const [x,y]=screen(anchor.x,anchor.y,anchor.z);
    button.style.left=x+'px';button.style.top=y+'px';
    button.hidden=x<10||x>width-10||y<8||y>height-8;
  }
}
function zoom(multiplier){
  camera.zoom=T.MathUtils.clamp(camera.zoom*multiplier,orbit.minZoom,orbit.maxZoom);
  camera.updateProjectionMatrix();orbit.update();schedule();
}
function rotate(delta){
  const offset=camera.position.clone().sub(orbit.target).applyAxisAngle(new T.Vector3(0,1,0),delta);
  camera.position.copy(orbit.target).add(offset);orbit.update();schedule();
}
document.querySelector('#minus').onclick=()=>zoom(1/1.25);
document.querySelector('#plus').onclick=()=>zoom(1.25);
document.querySelector('#reset').onclick=reset;
canvas.addEventListener('keydown',event=>{
  switch(event.key){
    case 'ArrowLeft':rotate(-preferredAngle);break;
    case 'ArrowRight':rotate(preferredAngle);break;
    case 'ArrowUp':case '+':case '=':zoom(1.25);break;
    case 'ArrowDown':case '-':zoom(1/1.25);break;
    case 'Home':reset();break;
    default:return;
  }
  event.preventDefault();
});
function select(id){
  if(window.parent!==window) {
    const origin=window.location.origin;
    window.parent.postMessage({type:'palace:select',id},origin==='null'?'*':origin);
  } else {
    const link=new URL('../index.html',location.href);
    link.hash=id;
    document.querySelector('#local-open').href=link;
    document.querySelector('#local-name').textContent=id==='taihe'?'太和殿':'乾清宫';
    document.querySelector('#local-description').textContent=id==='taihe'
      ? '故宫外朝三大殿之首，明清重大典礼在这里举行。'
      : '位于内廷中轴线，明代及清初皇帝在此居住和理政。';
    document.querySelector('#local-info').showModal();
  }
}
document.querySelector('#close-info').onclick=()=>document.querySelector('#local-info').close();
markerButtons.forEach(button=>button.onclick=()=>select(button.dataset.id));
const ray=new T.Raycaster();
let press=null,dragged=false;
canvas.addEventListener('pointerdown',e=>{
  if(press){dragged=true;return;}
  press={id:e.pointerId,x:e.clientX,y:e.clientY};dragged=e.button!==0;
});
canvas.addEventListener('pointermove',e=>{
  if(press&&Math.hypot(press.x-e.clientX,press.y-e.clientY)>5)dragged=true;
});
canvas.addEventListener('pointercancel',()=>{press=null;dragged=true});
canvas.addEventListener('pointerup',e=>{
  if(!press||press.id!==e.pointerId)return;
  press=null;if(dragged)return;
  if(model){
    ray.setFromCamera(new T.Vector2(e.clientX/width*2-1,1-e.clientY/height*2),camera);
    const hit=ray.intersectObjects(model.selectable.map(o=>o.region),false)[0];
    if(hit)select(hit.object.userData.id);
  }else{
    for(const {id,anchor} of markers){
      const [x,y]=screen(anchor.x,anchor.y*.4,anchor.z);
      if(Math.hypot(e.clientX-x,e.clientY-y)<17){select(id);break;}
    }
  }
});

// Software plan for browsers that disable GPU acceleration. The same camera
// and geographic anchors keep drag, wheel, keyboard and palace selection live.
const courts=[...SIDE_COURTYARDS,...SPECIAL_COURTYARDS];
const flatHalls=[...CENTRAL_HALLS,...courts.flatMap(c=>[courtyardMainHall(c),courtyardSideHall(c,-1),courtyardSideHall(c,1)]),
  ...Object.values(GATE).map(g=>({...g,eaveHeight:9,roofRise:5}))];
function drawPlan(ctx){
  ctx.clearRect(0,0,width,height);
  function polygon(c,points) {
    ctx.fillStyle=c;ctx.beginPath();
    points.forEach(([x,y,z],i)=>{const [px,py]=screen(x,y,z);if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);});
    ctx.closePath();ctx.fill();
  }
  function rect(c,x,y,z,w,d){
    polygon(c,[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]]);
  }
  rect('#84a29b',0,-3,-4,872,1072);
  rect('#b1b598',0,0,-4,804,1004);
  rect('#d7c9b5',0,.5,-3,697,898);
  rect('#eee2cc',0,1,0,12,884);
  rect('#86a99f',0,1,251,220,8);
  for(const [,x,z,w,d,a,h,rise] of sidePlan.buildings){
    const c=Math.cos(a),s=Math.sin(a);
    const pt=(dx,y,dz)=>[x+dx*c+dz*s,y,z-dx*s+dz*c];
    for(const side of [-1,1]){
      polygon(side<0?'#ab9675':'#c0a077',[pt(-w/2,h,side*d/2),pt(w/2,h,side*d/2),pt(w*.28,h+rise,0),pt(-w*.28,h+rise,0)]);
    }
  }
  for(const w of WALLS)rect('#a46550',w.x,w.height,w.z,w.width+1,w.depth+1);
  for(const c of courts) {
    rect('#b9a78a',c.x,1,c.z,c.width,c.depth);
    rect('#d9cab3',c.x,1.1,c.z,c.width-4,c.depth-4);
  }
  const sorted=[...flatHalls].sort((a,b)=>camera.position.x*(a.x-b.x)+camera.position.z*(a.z-b.z));
  for(const h of sorted) {
    const {x,z,width:w,depth:d}=h;
    const y=h.eaveHeight+(h.baseY||0),sx=x-w/2,ex=x+w/2,nz=z-d/2,sz=z+d/2;
    rect('#95523b',x,y*.6,z,w,d);
    const r=Math.max(0,(w-d)*.5),top=y+(h.roofRise||4);
    for(const side of [-1,1]) {
      const zz=side>0?sz:nz,xx=side>0?ex:sx;
      polygon(side>0?'#d8a652':'#bf904b',[[sx,y,zz],[ex,y,zz],[x+r,top,z],[x-r,top,z]]);
      polygon(side>0?'#b38549':'#e2b86f',[[xx,y,nz],[xx,y,sz],[x+side*r,top,z]]);
    }
  }
}
function fallback(){
  // A canvas cannot switch context types after an established WebGL context.
  // During context loss a separate layer preserves the OrbitControls target.
  let output=document.querySelector('#software');
  if(!output){output=document.createElement('canvas');output.id='software';output.ariaHidden='true';canvas.before(output);}
  flatContext=output.getContext('2d');renderer=null;
  const sync=()=>{const ratio=Math.min(devicePixelRatio||1,1.6);output.width=innerWidth*ratio;output.height=innerHeight*ratio;flatContext.setTransform(ratio,0,0,ratio,0,0);};
  sync();window.addEventListener('resize',sync);
  canvas.style.background='transparent';
}
function init(){
  try {
    renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    scene.add(new T.HemisphereLight(0xfff9ee,0xb9b9ad,1.5));
    const sun=new T.DirectionalLight(0xffefcc,2);
    sun.position.set(-530,880,380);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
    Object.assign(sun.shadow.camera,{left:-690,right:690,top:710,bottom:-710,near:1,far:2300});
    sun.shadow.normalBias=.85;sun.shadow.bias=-.0005;scene.add(sun);
    model=buildModel();scene.add(model.group);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();resize();},{once:true});
  }catch{fallback();}
  reset();resize();draw();
  status.hidden=true;controlsPane.hidden=false;
  document.body.dataset.ready='true';
  document.body.dataset.renderer=renderer?'webgl':'canvas';
  if(window.parent!==window)window.parent.postMessage({type:'palace:ready'},location.origin==='null'?'*':location.origin);
}
orbit.addEventListener('change',schedule);
window.addEventListener('resize',resize);
requestAnimationFrame(init);
