import { CENTRAL_HALLS, GATE } from './layout';
import { canStep, floorHeight, frontCourt } from './walk-navigation';

const halls = Object.fromEntries(CENTRAL_HALLS.map(hall => [hall.id, hall]));
function hallStop(id, hall, x, z, lookHeight, entry) {
  return { id, name: hall.name, en: hall.en, x: hall.x, z: hall.z, arrival: { x, z }, lookHeight, entry };
}

export const WALK_STOPS = [
  hallStop('taihemen', { ...GATE.taihemen, name: '太和门', en: 'Gate of Supreme Harmony' }, -9, GATE.taihemen.z+38, 8),
  hallStop('taihe', halls.taihedian, -15, 149, 21, frontCourt(halls.taihedian, 58)),
  hallStop('baohe', halls.baohedian, -9, -26, 19),
  hallStop('qianqing', halls.qianqinggong, -7, -194, 12, frontCourt(halls.qianqinggong, 37))
];

// The exhibition can also set visitors down at the palace entrance and garden.
// The four-stop classroom route keeps its original sequence through the halls.
const landings = [
  ...WALK_STOPS,
  hallStop('wumen', { ...GATE.wumen, name: '午门', en: 'Meridian Gate' }, -10, 480, 17),
  hallStop('garden', { x: 0, z: -414, name: '御花园', en: 'Imperial Garden' }, 8, -391, 8)
];

const [gateView, taiheView, baoheView, qianqingView] = WALK_STOPS.map(({arrival}) => [arrival.x, arrival.z]);
// Cross the gates on axis, use the front and back stairs, and pass the halls on their west side.
export const WALK_ROUTE = [
  gateView, [0, GATE.taihemen.z+23], [0, 157], taiheView, [-15, 127], [-42, 127], [-42, 53], [-17.3, 52],
  [-17.3, -20], baoheView, [-31.5, -36], [-31.5, -81.3], [0, -81.3], [0, -183], qianqingView
];

const compass = ['北', '东北', '东', '东南', '南', '西南', '西', '西北'];
const eyeHeight = 1.7;
const turn = Math.PI * 2;
const keyActions = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'backward', ArrowDown: 'backward',
  KeyA: 'left', KeyD: 'right', ArrowLeft: 'turnLeft', ArrowRight: 'turnRight',
  KeyQ: 'turnLeft', KeyR: 'turnRight', PageUp: 'lookUp', PageDown: 'lookDown',
  ShiftLeft: 'fast', ShiftRight: 'fast'
};
const actions = new Set(Object.values(keyActions));
const clampPitch = pitch => Math.max(-1.05, Math.min(1.16, pitch));

export function createWalk({ canvas, camera, onChange = () => {}, onEnter = () => {}, requestFrame = () => {} }) {
  const keys = new Map();
  const directions = new Set();
  let active = false, suspended = false, positioned = false;
  let x = 0, z = 0, yaw = 0, pitch = 0;
  let drag = null;

  function getState() {
    let nearest = WALK_STOPS[0], best = Infinity, nearbyId = null;
    for (const stop of landings) {
      const d = Math.hypot(x - stop.arrival.x, z - stop.arrival.z);
      if (d < best) { best = d; nearest = stop; }
      const entry = stop.entry;
      if (entry && x >= entry.minX && x <= entry.maxX && z >= entry.minZ && z <= entry.maxZ) nearbyId = stop.id;
    }
    const headingDegrees = Math.round(((yaw % turn + turn) % turn) * 360 / turn) % 360;
    return {
      active, suspended, x, z, yaw, pitch, headingDegrees,
      heading: compass[Math.round(headingDegrees / 45) % 8],
      nearest, nearbyId, distance: Math.round(Math.hypot(x - nearest.x, z - nearest.z))
    };
  }

  function changed() {
    yaw = (yaw % turn + turn) % turn;
    camera.position.set(x, floorHeight(x, z) + eyeHeight, z);
    camera.rotation.set(pitch, -yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    onChange(getState());
    requestFrame();
  }

  function clearInput() {
    keys.clear();
    directions.clear();
    const old = drag;
    drag = null;
    if (old && canvas.hasPointerCapture(old.id)) canvas.releasePointerCapture(old.id);
  }

  function goTo(id) {
    const stop = landings.find(item => item.id === id);
    if (!stop) return false;
    clearInput();
    positioned = true;
    ({ x, z } = stop.arrival);
    yaw = Math.atan2(stop.x - x, z - stop.z);
    pitch = Math.atan2(stop.lookHeight - floorHeight(x, z) - eyeHeight, Math.hypot(x - stop.x, z - stop.z));
    changed();
    return true;
  }

  function start(id) {
    active = true;
    suspended = false;
    if (id && goTo(id)) return;
    if (!positioned) goTo('taihe');
    else changed();
  }

  function stop() {
    active = false;
    suspended = false;
    clearInput();
    onChange(getState());
  }

  function suspend() {
    if (!active || suspended) return;
    suspended = true;
    clearInput();
    onChange(getState());
  }

  function resume() {
    if (!active || !suspended) return;
    suspended = false;
    changed();
  }

  function setDirection(action, pressed) {
    if (!active || suspended || !actions.has(action)) return;
    if (pressed) directions.add(action);
    else directions.delete(action);
    requestFrame();
  }

  function held(action) {
    if (directions.has(action)) return 1;
    for (const value of keys.values()) if (value === action) return 1;
    return 0;
  }

  // Small steps prevent fast movement crossing a wall on a slow animation frame.
  // Resolving the two axes separately also lets the player slide along buildings.
  function move(dx, dz) {
    let moved = false;
    const parts = Math.ceil(Math.hypot(dx, dz) / .45);
    if (!parts) return false;
    const stepX = dx / parts, stepZ = dz / parts;
    for (let i = 0; i < parts; i++) {
      if (Math.abs(stepX) > 1e-7 && canStep(x + stepX, z, floorHeight(x, z))) { x += stepX; moved = true; }
      if (Math.abs(stepZ) > 1e-7 && canStep(x, z + stepZ, floorHeight(x, z))) { z += stepZ; moved = true; }
    }
    return moved;
  }

  function tick(dtSeconds) {
    if (!active || suspended || (!keys.size && !directions.size)) return false;
    const dt = Math.min(.08, Math.max(0, dtSeconds || 0));
    const forward = held('forward') - held('backward');
    const strafe = held('right') - held('left');
    const turning = held('turnRight') - held('turnLeft');
    const tilt = held('lookUp') - held('lookDown');
    const previousPitch = pitch;
    yaw += turning * dt * 1.65;
    pitch = clampPitch(pitch + tilt * dt * 1.25);
    let moved = false;
    if (forward || strafe) {
      const step = dt * (held('fast') ? 24 : 10) / Math.hypot(forward, strafe);
      moved = move((Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * step,
        (-Math.cos(yaw) * forward + Math.sin(yaw) * strafe) * step);
    }
    if (moved || turning || pitch !== previousPitch) { changed(); return true; }
    // The first frame after idle can have a zero delta. A blocked step with a
    // real delta can stay idle until the next input, releasing the render loop.
    if (!dt && (forward || strafe || tilt)) requestFrame();
    return false;
  }

  window.addEventListener('keydown', event => {
    if (!active || suspended || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.('input, textarea, select, [contenteditable="true"], dialog[open]')) return;
    if (event.code === 'KeyE') {
      const { nearbyId } = getState();
      if (nearbyId && !event.repeat) { event.preventDefault(); onEnter(nearbyId); }
    } else if (keyActions[event.code]) {
      event.preventDefault();
      keys.set(event.code, keyActions[event.code]);
      requestFrame();
    }
  });
  window.addEventListener('keyup', event => {
    if (keys.delete(event.code) && (keys.size || directions.size)) requestFrame();
  });
  window.addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
  canvas.addEventListener('pointerdown', event => {
    if (!active || suspended || drag || event.button !== 0) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const sensitivity = event.pointerType === 'touch' ? .005 : .0035;
    yaw += (event.clientX - drag.x) * sensitivity;
    pitch = clampPitch(pitch - (event.clientY - drag.y) * sensitivity);
    drag.x = event.clientX;
    drag.y = event.clientY;
    changed();
  });
  function endDrag(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  return { start, stop, tick, goTo, suspend, resume, getState, setDirection };
}
