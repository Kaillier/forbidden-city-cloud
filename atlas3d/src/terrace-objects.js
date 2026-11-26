import * as T from 'three';
import { REAR_PLATFORMS, TERRACE } from './layout';

// Static adaptations from digital-forbidden-city (Decor.tsx) and
// forbidden-city-3d (TaiheTerraceInstruments and QianqingTerraceBurners).
// Local axes point east (+X) and south (+Z). Heights follow the atlas platforms.
const top = TERRACE.upper.height;
export const TERRACE_OBJECTS = [
  ...[-44, -32, -20, 20, 32, 44].map(x => ({ kind: 'ding', x, z: 133, y: top, width: 1.9, depth: 1.5 })),
  ...[-34, 34].map(x => ({ kind: 'crane', x, z: 118, y: top, width: 1.7, depth: 2.35, angle: -Math.sign(x) * .45 })),
  { kind: 'sundial', x: 18, z: 112, y: top, width: 1.6, depth: 1.6 },
  { kind: 'measure', x: -18, z: 112, y: top, width: 1.6, depth: 1.6 },
  ...[-16.2, -6.5, 6.5, 16.2].map(x => ({
    kind: 'burner', x, z: REAR_PLATFORMS.qianqing.maxZ - 3, y: REAR_PLATFORMS.qianqing.height,
    width: 1.24, depth: 1.08
  }))
];

function lathe(profile, sides = 16) {
  return new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), sides);
}

function vessel(emit, gilt) {
  const material = gilt ? 'goldTrim' : 'bronze';
  const scale = gilt ? 1 : 1.22;
  const add = geometry => emit(material, geometry.scale(scale, scale, scale));
  for (let i = 0; i < 3; i++) {
    const a = (i + .5) * Math.PI * 2 / 3;
    add(new T.CylinderGeometry(.085, .105, .4, 6).translate(.31 * Math.cos(a), .2, .31 * Math.sin(a)));
  }
  // Lathe the broad body, raised rim and lid as one profile. The handles keep
  // their apertures when viewed close up against the light paving.
  add(lathe(gilt
    ? [[0,.25],[.34,.25],[.42,.35],[.49,.55],[.47,.74],[.34,.91],[.34,1.01],[.52,1.04],[.50,1.10],[.32,1.27],[.1,1.37],[.12,1.43],[.07,1.52],[0,1.59]]
    : [[0,.32],[.32,.32],[.49,.41],[.60,.63],[.61,.77],[.53,.94],[.42,1.00],[.46,1.05],[.51,1.08],[.43,1.14],[.23,1.27],[.10,1.30],[.12,1.39],[0,1.47]]));
  for (const side of [-1, 1]) {
    const ear = new T.TorusGeometry(gilt ? .16 : .20, .037, 5, 12);
    if (gilt) ear.rotateY(Math.PI / 2);
    add(ear.translate(side * (gilt ? .47 : .53), gilt ? .91 : .92, 0));
  }
}

function crane(emit) {
  emit('marble', new T.CylinderGeometry(.65,.79,.25,8).translate(0,.125,0));
  emit('marble', new T.CylinderGeometry(.59,.65,.16,8).translate(0,.33,0));
  const bronze = geometry => emit('bronze', geometry);
  const oval = (x,y,z,w,h,d) => bronze(new T.SphereGeometry(1,10,6).scale(w,h,d).translate(x,y,z));
  for (const side of [-1, 1]) {
    bronze(new T.CylinderGeometry(.031,.043,.98,6).translate(side*.15,.90,.045));
    oval(side*.15,.42,-.06,.085,.036,.15);
  }
  oval(0,1.54,.06,.36,.42,.56);
  for (const side of [-1, 1]) oval(side*.26,1.53,.17,.14,.34,.52);
  bronze(new T.ConeGeometry(.22,.83,8).rotateX(2.2).translate(0,1.33,.55));
  const neck = [[0,1.63,-.24],[.05,1.88,-.42],[.14,2.25,-.43],[.12,2.52,-.69]]
    .map(point => new T.Vector3(...point));
  bronze(new T.TubeGeometry(new T.CatmullRomCurve3(neck),12,.076,7,false));
  oval(.12,2.53,-.72,.115,.12,.15);
  bronze(new T.ConeGeometry(.052,.40,7).rotateX(-Math.PI/2-.12).translate(.12,2.56,-.99));
}

function stoneInstrument(emit, sundial) {
  const stone = geometry => emit('marble', geometry);
  const block = (x,y,z,w,h,d) => stone(new T.BoxGeometry(w,h,d).translate(x,y,z));
  block(0,.085,0,1.60,.17,1.60);
  block(0,.23,0,1.42,.12,1.42);
  block(0,.37,0,1.28,.16,1.28);
  if (sundial) {
    for (const side of [-1, 1]) block(side*.32,.96,0,.31,1.02,.38);
    block(0,1.54,0,1.43,.16,.77);
    block(0,1.74,0,.61,.25,.50);
    const tilt = -50 * Math.PI / 180;
    stone(new T.CylinderGeometry(.52,.52,.09,24).rotateX(tilt).translate(0,2.20,0));
    emit('bronze',new T.CylinderGeometry(.015,.019,.80,8).rotateX(tilt).translate(0,2.20,0));
    return;
  }
  // The measuring vessel is kept inside a pierced stone canopy.
  block(0,.70,0,.76,.50,.76);
  block(0,1.12,0,1.30,.34,1.30);
  for (const x of [-.45,.45]) for (const z of [-.45,.45]) block(x,1.70,z,.26,.84,.26);
  block(0,2.19,0,1.28,.18,1.28);
  stone(new T.CylinderGeometry(.21,1.07,.39,4,1,false,Math.PI/4).translate(0,2.47,0));
  block(0,2.69,0,.44,.09,.18);
}

export function addTerraceObjects({ piece }) {
  for (const item of TERRACE_OBJECTS) {
    const emit = (material, geometry) => piece(material, geometry, item.x, item.y, item.z, item.angle || 0);
    if (item.kind === 'crane') crane(emit);
    else if (item.kind === 'sundial' || item.kind === 'measure') stoneInstrument(emit, item.kind === 'sundial');
    else vessel(emit, item.kind === 'burner');
  }
}
