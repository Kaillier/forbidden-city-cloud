import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CENTRAL_HALLS, GATE } from './layout';

// Centres and picking footprints share the metre grid used to build the city.
const halls = Object.fromEntries(CENTRAL_HALLS.map(hall => [hall.id, hall]));
function hallView(hall, span) {
  const height = hall.baseY + hall.baseHeight + hall.eaveHeight + hall.roofRise;
  return { x: hall.x, y: height * .42, z: hall.z, span, w: hall.width + 8, d: hall.depth + 8, h: height + 2 };
}
const exhibits = {
  city: {x:0, y:1, z:-4, w:878, d:1080, h:2},
  wumen: {x:0, y:10, z:GATE.wumen.z + 11, span:235, w:181, d:82, h:35},
  taihe: hallView(halls.taihedian, 146),
  qianqing: hallView(halls.qianqinggong, 112),
  garden: {x:0, y:4, z:-410, span:205, w:203, d:59, h:17}
};

const tau = 2 * Math.PI;
const homeYaw = -.36, homePolar = .94, distance = 2400;
const unitY = new T.Vector3(0,1,0);
const cardinals = ['N','NE','E','SE','S','SW','W','NW'];
const nearestTurn = (start,end) => Math.atan2(Math.sin(end-start),Math.cos(end-start));

export function createGalleryCamera({ stage, canvas, camera, requestFrame, onSelect }) {
  const $ = id => document.getElementById(id);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping=false;
  orbit.enablePan=true; orbit.screenSpacePanning=false;
  orbit.minPolarAngle=.035; orbit.maxPolarAngle=Math.PI*.487;
  orbit.minZoom=.55; orbit.maxZoom=33;
  orbit.rotateSpeed=.76; orbit.zoomSpeed=.9; orbit.panSpeed=.75;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const spinButton = $('spin'), needle = $('compass-needle'), azimuth = $('azimuth');
  const buttons = [...stage.querySelectorAll('.marker[data-id]')];
  const ray = new T.Raycaster(), pointer = new T.Vector2(), offset = new T.Vector3();
  const boxes = Object.entries(exhibits).map(([id, view]) => {
    const box = new T.Mesh(new T.BoxGeometry(view.w,view.h,view.d));
    box.position.set(view.x, id==='city' ? -1.1 : view.h/2, view.z);
    box.userData.id=id; box.updateMatrixWorld(); return box;
  });
  const anchors = buttons.filter(button=>exhibits[button.dataset.id]).map(button=>{
    const view=exhibits[button.dataset.id];
    return { button, anchor:new T.Vector3(view.x,view.h+2,view.z) };
  });
  let width=1, height=1, halfHeight=520, active=true, selected='city';
  let spinning=false, tween=null, lastHeading=-1;
  // Keep the selected composition fitted while changing between desktop and mobile.
  let framing=true;

  function setSpin(value) {
    spinning=Boolean(value && active && !document.hidden && !motion.matches);
    if(spinButton) {
      spinButton.disabled=motion.matches;
      spinButton.setAttribute('aria-pressed',String(spinning));
      const label=spinning?'暂停环绕':'自动环绕';
      spinButton.title=motion.matches?'系统已开启减少动态，可使用左右转向':label;
      spinButton.setAttribute('aria-label',spinButton.title);
      const text=spinButton.querySelector('[data-spin-label], .spin-label');
      if(text)text.textContent=label;
    }
    if(spinning)requestFrame();
  }
  function interrupt() { tween=null; setSpin(false); }
  orbit.addEventListener('start',()=>{ interrupt(); framing=false; });
  orbit.addEventListener('change',requestFrame);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) interrupt(); });
  motion.addEventListener('change',()=>{
    setSpin(false);
    if(tween && motion.matches) focus(selected,false);
  });
  if(spinButton)spinButton.onclick=()=>{ tween=null; setSpin(!spinning); };

  function desiredZoom(view) {
    if(view===exhibits.city) return 1;
    // Leave a little of the building's courtyard in the view on every aspect ratio.
    return T.MathUtils.clamp(halfHeight / Math.max(view.span*.5 / (width/height),view.span*.39),1,orbit.maxZoom);
  }
  function pose(target,yaw,polar,zoom) {
    orbit.target.copy(target);
    camera.position.setFromSphericalCoords(distance,polar,yaw).add(target);
    camera.zoom=zoom; camera.updateProjectionMatrix(); orbit.update();
  }
  function focus(id,animate=true) {
    if(!Object.hasOwn(exhibits,id))return false;
    interrupt(); framing=true; selected=id;
    const view=exhibits[id];
    const target=new T.Vector3(view.x,view.y,view.z);
    const initialYaw=orbit.getAzimuthalAngle(), initialPolar=orbit.getPolarAngle();
    const yaw=id==='city' ? initialYaw+nearestTurn(initialYaw,homeYaw) : initialYaw;
    const polar=id==='city' ? homePolar : 1.04;
    if(animate && !motion.matches && active && !document.hidden) {
      tween={start:performance.now(),from:orbit.target.clone(),target,
        initialYaw,initialPolar,yaw,polar,initialZoom:camera.zoom,view};
    }else pose(target,yaw,polar,desiredZoom(view));
    for(const {button} of anchors) {
      const current=button.dataset.id===selected;
      button.classList.toggle('selected',current);
      button.setAttribute('aria-pressed',String(current));
    }
    onSelect(id);
    requestFrame();
    return true;
  }
  function resize(w,h) {
    width=Math.max(1,w);height=Math.max(1,h);
    const aspect=width/height;
    // Fits the farthest moat corner for a full rotation at the home pitch.
    halfHeight=Math.max(445,710/aspect);
    camera.left=-halfHeight*aspect; camera.right=-camera.left;
    camera.top=halfHeight; camera.bottom=-halfHeight;
    if(framing && !tween)camera.zoom=desiredZoom(exhibits[selected]);
    camera.updateProjectionMatrix(); requestFrame();
  }
  function rotate(amount) {
    offset.copy(camera.position).sub(orbit.target).applyAxisAngle(unitY,amount);
    camera.position.copy(orbit.target).add(offset); orbit.update(); requestFrame();
  }
  function nudge(amount) { interrupt(); rotate(amount); }
  function tilt(amount) {
    interrupt();
    const polar=T.MathUtils.clamp(orbit.getPolarAngle()+amount,orbit.minPolarAngle,orbit.maxPolarAngle);
    pose(orbit.target,orbit.getAzimuthalAngle(),polar,camera.zoom); requestFrame();
  }
  function zoom(factor) {
    interrupt(); framing=false;
    camera.zoom=T.MathUtils.clamp(camera.zoom*factor,orbit.minZoom,orbit.maxZoom);
    camera.updateProjectionMatrix(); orbit.update(); requestFrame();
  }
  $('reset').onclick=()=>focus('city');
  $('minus').onclick=()=>zoom(1/1.25);
  $('plus').onclick=()=>zoom(1.25);
  if($('rotate-left'))$('rotate-left').onclick=()=>nudge(Math.PI/12);
  if($('rotate-right'))$('rotate-right').onclick=()=>nudge(-Math.PI/12);
  canvas.addEventListener('keydown',event=>{
    if(!active)return;
    switch(event.key){
      case 'ArrowLeft': nudge(Math.PI/12); break;
      case 'ArrowRight': nudge(-Math.PI/12); break;
      case 'ArrowUp': case '+': case '=': zoom(1.25); break;
      case 'ArrowDown': case '-': zoom(1/1.25); break;
      case 'PageUp': tilt(-.12); break;
      case 'PageDown': tilt(.12); break;
      case 'Home': focus('city'); break;
      default:return;
    }
    event.preventDefault();
  });
  for(const {button} of anchors)button.onclick=()=>focus(button.dataset.id);
  let press=null;
  canvas.addEventListener('pointerdown',event=>{
    if(!active || !event.isPrimary || event.button!==0){press=null;return;}
    press={id:event.pointerId,x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener('pointermove',event=>{
    if(press && Math.hypot(event.clientX-press.x,event.clientY-press.y)>5)press=null;
  });
  canvas.addEventListener('pointercancel',()=>{press=null;});
  canvas.addEventListener('pointerup',event=>{
    if(!active || !press || press.id!==event.pointerId)return;
    press=null;
    const rect=stage.getBoundingClientRect();
    pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    camera.updateMatrixWorld(); ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(boxes,false)[0];
    if(hit)focus(hit.object.userData.id);
  });

  function tick(now,dt) {
    if(tween) {
      const t=T.MathUtils.clamp((now-tween.start)/660,0,1);
      const k=t*t*(3-2*t);
      const target=offset.lerpVectors(tween.from,tween.target,k);
      const zoom=Math.exp(T.MathUtils.lerp(Math.log(tween.initialZoom),Math.log(desiredZoom(tween.view)),k));
      pose(target,T.MathUtils.lerp(tween.initialYaw,tween.yaw,k),T.MathUtils.lerp(tween.initialPolar,tween.polar,k),zoom);
      if(t<1)requestFrame();else tween=null;
    }else if(spinning)rotate(-dt*.105);
    camera.updateMatrixWorld();
    // Direct THREE azimuth describes the camera's position. The reading is the
    // direction it faces on the exhibition's north-up map, with east at +X.
    const bearing=Math.round(((-orbit.getAzimuthalAngle()%tau+tau)%tau)*360/tau)%360;
    if(bearing!==lastHeading) {
      if(azimuth)azimuth.textContent=cardinals[Math.round(bearing/45)%8]+' / '+String(bearing).padStart(3,'0')+'°';
      if(needle)needle.style.transform='rotate('+(-bearing)+'deg)';
      lastHeading=bearing;
    }
    for(const {button,anchor} of anchors) {
      offset.copy(anchor).project(camera);
      const x=(offset.x+1)*width/2,y=(1-offset.y)*height/2;
      button.style.left=x+'px';button.style.top=y+'px';
      button.hidden=x<14||x>width-14||y<12||y>height-10||Math.abs(offset.z)>1;
    }
  }
  function setActive(value) {
    interrupt(); press=null; active=value; orbit.enabled=value;
  }
  setSpin(false);
  return { focus, resize, tick, setActive, interrupt, get selected(){return selected;} };
}
