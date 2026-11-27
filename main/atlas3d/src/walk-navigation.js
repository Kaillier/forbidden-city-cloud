import {
  CENTRAL_HALLS, GATE, REAR_PLATFORMS,
  TERRACE
} from './layout';
import { precinctBlocked, precinctFloorHeight } from './precincts';
import { addBoundaryObstacles, gardenFloorHeight } from './city-boundary';
import { THREE_HALL_TIERS, threeHallFloorHeight } from './three-hall-terrace';
import { bridgeHeight, inJinshui, JINSHUI_BRIDGES, otherWaterBlocked } from './jinshui';
import { TERRACE_OBJECTS } from './terrace-objects';

const radius = 0.52;
const cellSize = 32;
const cells = new Map();
const ground = 0.38;
const platforms = Object.values(REAR_PLATFORMS);
const stairs = [
  { ...TERRACE.frontStair, minX: -15, maxX: 15 },
  TERRACE.rearStair,
  { minX: -8, maxX: 8, lowZ: -211, highZ: -219, lowY: 0, highY: 2.4 }
];

// Each obstacle is registered with the map squares touched by its rotated footprint.
// Checking only the current square keeps long walks through the side courts cheap.
function obstacle(x, z, width, depth, angle = 0) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const halfW = width / 2 + radius, halfD = depth / 2 + radius;
  const extentX = Math.abs(c) * halfW + Math.abs(s) * halfD;
  const extentZ = Math.abs(s) * halfW + Math.abs(c) * halfD;
  const box = { x, z, c, s, halfW, halfD };
  for (let i = Math.floor((x - extentX) / cellSize); i <= Math.floor((x + extentX) / cellSize); i++) {
    for (let j = Math.floor((z - extentZ) / cellSize); j <= Math.floor((z + extentZ) / cellSize); j++) {
      const key = i + ',' + j;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(box);
    }
  }
}

function gate(x, z, width, depth, opening) {
  const wing = (width - opening) / 2;
  for (const side of [-1, 1]) obstacle(x + side * (wing + opening) / 2, z, wing, depth);
}

function hallBase(hall) {
  return { width: hall.width + 3.8, depth: hall.depth + 3.4 };
}

export function frontCourt(hall, reach) {
  const { width, depth } = hallBase(hall);
  const front = hall.z + depth / 2 + radius;
  // Include the front corners and a player's width around the contact line.
  const halfWidth = width / 2 + radius * 3;
  return { minX: hall.x - halfWidth, maxX: hall.x + halfWidth, minZ: front - 2 * radius, maxZ: front + reach };
}

for (const hall of CENTRAL_HALLS) {
  const { width, depth } = hallBase(hall);
  obstacle(hall.x, hall.z, width, depth);
}
for (const object of TERRACE_OBJECTS) obstacle(object.x, object.z, object.width, object.depth, object.angle);
for (const g of [GATE.taihemen,GATE.qianqingmen,GATE.kunningmen]) gate(g.x, g.z, g.width, g.depth, 7);
addBoundaryObstacles(obstacle);
for(const tier of THREE_HALL_TIERS) {
  for(const [x1,z1,x2,z2] of tier.rails)
    obstacle((x1+x2)/2,(z1+z2)/2,Math.abs(x2-x1)+.24,Math.abs(z2-z1)+.24);
  for(const f of tier.sideFlights)for(const s of [-1,1])
    obstacle((f.xToe+f.xEdge)/2,f.z+s*(f.width/2-.1),Math.abs(f.xToe-f.xEdge),.20);
}
for (const bridge of JINSHUI_BRIDGES) {
  for (const side of [-1,1]) obstacle(bridge.x+side*(bridge.width/2-.18),bridge.z,.42,bridge.length);
}

export function floorHeight(x, z) {
  let y = z < -375 && Math.abs(x) < 105 ? Math.max(ground,gardenFloorHeight(x,z)) : Math.max(ground,threeHallFloorHeight(x,z,radius));
  for (const p of platforms) {
    if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) y = Math.max(y, p.height);
  }
  for (const stair of stairs) {
    if (x < stair.minX + radius || x > stair.maxX - radius) continue;
    const t = (z - stair.lowZ) / (stair.highZ - stair.lowZ);
    if (t >= 0 && t <= 1) y = Math.max(y, ground + t * (stair.highY - ground));
  }
  y = Math.max(y, bridgeHeight(x,z,radius) ?? ground, precinctFloorHeight(x,z));
  return y;
}

export function canStep(x, z, fromHeight) {
  // The gallery table extends just beyond the mapped outer banks.
  if (Math.abs(x)>435 || z < -540 || z > 532) return false;
  if (inJinshui(x,z,radius) && bridgeHeight(x,z,radius) === null) return false;
  if (precinctBlocked(x,z,radius) || otherWaterBlocked(x,z)) return false;
  if (Math.abs(floorHeight(x, z) - fromHeight) > .55) return false;
  const nearby = cells.get(Math.floor(x / cellSize) + ',' + Math.floor(z / cellSize));
  return !nearby?.some(box => {
    const dx = x - box.x, dz = z - box.z;
    return Math.abs(box.c * dx - box.s * dz) <= box.halfW && Math.abs(box.s * dx + box.c * dz) <= box.halfD;
  });
}
