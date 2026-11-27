import { CENTRAL_HALLS, GATE, REAR_PLATFORMS } from './layout';
import { THREE_HALL_TIERS } from './three-hall-terrace';
import { CORNER_TOWERS, GARDEN_PAVILIONS, INNER_WALLS, OUTER_GATES, OUTER_WALLS, WUMEN_WINGS } from './city-boundary';
import { drawJinshuiMap, drawMoatMap, drawPrecinctMap, nearbyPrecinctLandmark } from './precinct-map';
import { WALK_ROUTE, WALK_STOPS } from './walk';
import { TERRACE_OBJECTS } from './terrace-objects';

const $ = id => document.getElementById(id);
const stops = {
  taihemen: ['外朝 · 宫门', '循金水桥向北，穿过太和门，便是三大殿。'],
  taihe: ['外朝 · 前三殿', '走近台上的铜鼎与铜鹤，或进殿寻找御座旁的蓝色香炉。'],
  baohe: ['外朝 · 前三殿', '沿殿侧向北，走下三台，便可望见乾清门。'],
  qianqing: ['内廷 · 后三宫', '进殿抬头，读一读宝座上方的“正大光明”匾。']
};
// Only describe a terrace object while it is close and in front of the visitor.
const objects = {
  ding: ['铜鼎', 'Bronze Tripod', '从两耳向下看，三足托起鼎身。沿台面望去，铜鼎分列在中轴两侧。'],
  crane: ['铜鹤', 'Bronze Crane', '顺着细长的鹤颈找到鹤喙，再向中轴另一侧望去，那里还有一只铜鹤。'],
  sundial: ['日晷', 'Sundial', '石盘中央穿着一根晷针。阳光照在针上，投向盘面的影子用来辨认时刻。'],
  measure: ['嘉量石亭', 'Pavilion of the Grain Measure', '嘉量是古代计量容积的标准器。殿前用一座小石亭安放它。'],
  burner: ['鎏金香炉', 'Gilt Incense Burner', '四座香炉分列在乾清宫月台上。沿中央御路抬头，可望见殿名匾额。']
};
function nearbyObject(state) {
  let closest, distance = 7;
  const forwardX = Math.sin(state.yaw), forwardZ = -Math.cos(state.yaw);
  for (const item of TERRACE_OBJECTS) {
    const dx = item.x - state.x, dz = item.z - state.z;
    const d = Math.hypot(dx,dz);
    if (d < distance && dx * forwardX + dz * forwardZ > d * .62) {
      closest = item; distance = d;
    }
  }
  return closest?.kind;
}
const otherGates = [
  ['wumen', '午门', 'Meridian Gate'], ['shenwumen', '神武门', 'Gate of Divine Prowess'],
  ['donghuamen', '东华门', 'East Glorious Gate'], ['xihuamen', '西华门', 'West Glorious Gate'],
  ['qianqingmen', '乾清门', 'Gate of Heavenly Purity'], ['kunningmen', '坤宁门', 'Gate of Earthly Tranquility']
].map(([id, name, en]) => ({ ...(OUTER_GATES[id] || GATE[id]), id, name, en }));
const gardenPlaces = GARDEN_PAVILIONS.map(p=>({...p,zoneLabel:'御花园 · 园亭',nearbyRange:18}));
const otherPlaces = [...otherGates, ...gardenPlaces, ...CENTRAL_HALLS.filter(h => !['taihedian','baohedian','qianqinggong'].includes(h.id))];
const away = {id:'grounds', name:'宫城院落', en:'Palace Courtyards'};

function currentPlace(state) {
  if (state.nearbyId) return WALK_STOPS.find(p => p.id === state.nearbyId);
  const stop = state.nearest;
  if (Math.hypot(state.x - stop.arrival.x, state.z - stop.arrival.z) <= 15) return stop;
  let place = state.distance < 85 ? stop : away;
  let distance = Math.min(46, state.distance);
  for (const p of otherPlaces) {
    const d = Math.hypot(state.x - p.x, state.z - p.z);
    if (d < distance && d <= (p.nearbyRange ?? Infinity)) { place = p; distance = d; }
  }
  return nearbyPrecinctLandmark(state.x,state.z,Math.min(16,distance)) || place;
}

const mapWalls = [...OUTER_WALLS, ...INNER_WALLS];
const mapGates = [...Object.entries(GATE).filter(([id])=>!Object.hasOwn(OUTER_GATES,id)).map(([,g])=>g), ...Object.values(OUTER_GATES)];
const mapPlatforms = Object.values(REAR_PLATFORMS);

function drawRouteMap(state) {
  const map = $('route-plan');
  const ctx = map.getContext('2d');
  if (!ctx) return;
  // North is up. Fit the same palace coordinates used by the player and the scene.
  const w = map.clientWidth, h = map.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  map.width = Math.round(w * ratio); map.height = Math.round(h * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.fillStyle = '#eae8d8'; ctx.fillRect(0, 0, w, h);
  const scale = Math.min((w - 9) / 860, (h - 28) / 1040);
  ctx.translate(w / 2, h / 2 - 4);
  ctx.scale(scale, scale);
  function slab(x, z, width, depth, color) {
    ctx.fillStyle = color; ctx.fillRect(x - width/2, z - depth/2, width, depth);
  }
  slab(0, -4, 878, 1080, '#ced0b8');
  drawMoatMap(ctx);
  slab(0, -4, 704, 910, '#947561');
  slab(0, -4, 691, 896, '#f1ebd6');
  drawPrecinctMap(ctx,true);
  drawJinshuiMap(ctx);
  for(const [i,tier] of THREE_HALL_TIERS.entries()){
    ctx.beginPath();
    tier.ring.forEach(([x,z],k)=>k ? ctx.lineTo(x,z) : ctx.moveTo(x,z));
    ctx.closePath();ctx.fillStyle=['#cdbfa3','#d9cdb1','#e4dbc3'][i];ctx.fill();
  }
  for (const p of mapPlatforms) slab((p.minX+p.maxX)/2,(p.minZ+p.maxZ)/2,p.maxX-p.minX,p.maxZ-p.minZ,'#dfd7bd');
  for (const w of mapWalls) slab(w.x,w.z,w.width,w.depth,'#ab8c73');
  for (const tower of CORNER_TOWERS) slab(tower.x,tower.z,tower.width,tower.depth,'#a28362');
  for (const wing of WUMEN_WINGS) slab(wing.x,wing.z,wing.width,wing.depth,'#aa856d');
  for (const p of GARDEN_PAVILIONS) slab(p.x,p.z,p.size,p.size,'#ad9571');
  for (const h of CENTRAL_HALLS) slab(h.x,h.z,h.width+4,h.depth+4,'#a18660');
  for (const g of mapGates) {
    ctx.save(); ctx.translate(g.x,g.z); ctx.rotate(-(g.rotation || 0));
    slab(0,0,g.width,g.depth,'#967b5e'); ctx.restore();
  }
  ctx.strokeStyle='#975240';ctx.lineWidth=1.15/scale;ctx.setLineDash([3/scale,2/scale]);
  ctx.beginPath();
  WALK_ROUTE.forEach(([x,z],i)=>{if(i===0)ctx.moveTo(x,z);else ctx.lineTo(x,z);});
  ctx.stroke();ctx.setLineDash([]);
  WALK_STOPS.forEach((p,i)=>{
    const {x,z}=p.arrival;
    ctx.beginPath();ctx.arc(x,z,2.4/scale,0,2*Math.PI);ctx.fillStyle='#fff9e9';ctx.fill();ctx.stroke();
    ctx.save();ctx.translate(x,z);ctx.scale(1/scale,1/scale);
    const side=i%2===0?1:-1;
    ctx.font='600 10px "Songti SC",serif';ctx.textAlign=side===1?'left':'right';
    ctx.lineWidth=2.8;ctx.strokeStyle='#f6f0df';ctx.strokeText(p.name,side*6,3);
    ctx.fillStyle='#473c2e';ctx.fillText(p.name,side*6,3);ctx.restore();
  });
  ctx.translate(state.x,state.z);ctx.rotate(state.yaw);ctx.scale(1/scale,1/scale);
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();
  ctx.fillStyle='#9b4132';ctx.fill();ctx.strokeStyle='#fff5df';ctx.lineWidth=1.3;ctx.stroke();
}

export function setupWalkGuide({walk,canvas,enter}) {
  const route = $('route-dialog'), enterButton = $('enter-hall');
  const buttons = new Map();
  for (const p of WALK_STOPS) {
    const button = document.createElement('button');
    const words = document.createElement('span');
    const name = document.createElement('strong'), detail = document.createElement('small');
    name.textContent = p.name;
    detail.textContent = p.entry ? '建筑与殿内实景' : '建筑外观';
    words.append(name,detail); button.append(words);
    button.setAttribute('aria-label', '前往' + p.name);
    button.onclick = () => { walk.goTo(p.id); route.close(); };
    buttons.set(p.id,button); $('route-list').append(button);
  }
  $('route-open').onclick = () => {
    walk.suspend();
    route.showModal();
    const state = walk.getState();
    for (const [id, btn] of buttons) {
      if (state.nearest.id === id && state.distance < 85) btn.setAttribute('aria-current','location');
      else btn.removeAttribute('aria-current');
    }
    drawRouteMap(state);
    $('route-close').focus({preventScroll:true});
  };
  $('route-close').onclick = () => route.close();
  route.addEventListener('close',() => {
    if (walk.getState().active) { walk.resume(); canvas.focus({preventScroll:true}); }
  });
  window.addEventListener('resize',() => { if (route.open) drawRouteMap(walk.getState()); });
  enterButton.onclick = () => { const id=walk.getState().nearbyId; if(id) enter(id); };
  for (const button of document.querySelectorAll('[data-direction]')) {
    let pointer = null;
    button.onpointerdown = event => {
      if (event.button !== 0 || pointer !== null) return;
      event.preventDefault();
      pointer = event.pointerId; button.setPointerCapture(pointer);
      walk.setDirection(button.dataset.direction,true); button.classList.add('held');
    };
    function release(event) {
      if (event.pointerId !== pointer) return;
      pointer = null;
      walk.setDirection(button.dataset.direction,false); button.classList.remove('held');
    }
    button.onpointercancel=button.onpointerup=button.onlostpointercapture=release;
    // Native button activation by keyboard or assistive technology takes a step.
    button.onclick = event => {
      if (event.detail !== 0) return;
      walk.setDirection(button.dataset.direction,true); walk.tick(.08);
      walk.setDirection(button.dataset.direction,false);
    };
  }
  let lastPlace, lastEntry, lastHeading;
  return function update(state) {
    if (!state.active) return;
    const place = currentPlace(state);
    const object = nearbyObject(state);
    const label = object || place.id;
    if (lastPlace !== label) {
      const [zone, clue] = stops[place.id] || [place.ring ? place.zone+' · 附近建筑' : place.zoneLabel || '宫城 · 步行漫游', '打开游览路线，可前往开放宫殿的实景入口。'];
      const [name, en, text] = objects[object] || [place.name, place.en, clue];
      $('place-zone').textContent = object ? (object==='burner'?'内廷 · 乾清宫月台':'外朝 · 太和殿月台') : zone;
      $('place-name').textContent = name; $('place-en').textContent = en || '';
      $('place-en').hidden = !en;
      $('place-clue').textContent = text;
      lastPlace = label;
    }
    if (lastEntry !== state.nearbyId) {
      enterButton.hidden = !state.nearbyId;
      if (state.nearbyId) enterButton.querySelector('span').textContent = '进入' + place.name + '实景';
      lastEntry = state.nearbyId;
    }
    const heading = state.heading + ' ' + state.headingDegrees + '°';
    if (lastHeading !== heading) { $('heading').textContent = heading; lastHeading = heading; }
  };
}
