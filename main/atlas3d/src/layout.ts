// Adapted from zghstart/digital-forbidden-city (MIT). See ../CREDITS.md.
import type { HallDef, PavilionDef, CourtyardDef, WallDef } from "./world-types";
/**
 * World axes: +X = east, +Z = south, -Z = north. One unit = one metre.
 * The model is a scholarly reconstruction, not a survey-grade record.
 */
export const WORLD = {
  /** Inside faces of the palace wall. */
  bounds: { west: -348, east: 348, north: -452, south: 444 },
  wallHeight: 10.4,
  wallThickness: 6.2,
  moat: { west: -402, east: 402, north: -506, south: 498, width: 30, waterY: -1.15 },
  ground: 0,
  playBounds: { west: -780, east: 780, north: -860, south: 860 },
};

export const CENTRAL_HALLS: HallDef[] = [
  {
    id: 'taihedian',
    name: '太和殿',
    en: 'Hall of Supreme Harmony',
    x: 0,
    z: 76,
    width: 64,
    depth: 37,
    eaveHeight: 16.8,
    lowerEaveHeight: 9.8,
    roofRise: 10.2,
    roof: 'hip',
    doubleEave: true,
    baseY: 7.8,
    baseHeight: 0.9,
    bays: 11,
    detail: 'high',
    plaque: '太和殿',
    variant: 'imperial',
  },
  {
    id: 'zhonghedian',
    name: '中和殿',
    en: 'Hall of Central Harmony',
    x: 0,
    z: 4,
    width: 24,
    depth: 24,
    eaveHeight: 10.8,
    roofRise: 8.6,
    roof: 'pyramid',
    baseY: 7.8,
    baseHeight: 0.9,
    bays: 5,
    detail: 'high',
    plaque: '中和殿',
    variant: 'imperial',
  },
  {
    id: 'baohedian',
    name: '保和殿',
    en: 'Hall of Preserving Harmony',
    x: 0,
    z: -64,
    width: 50,
    depth: 25,
    eaveHeight: 15.1,
    lowerEaveHeight: 8.7,
    roofRise: 8.0,
    roof: 'xieshan',
    doubleEave: true,
    baseY: 7.8,
    baseHeight: 0.9,
    bays: 9,
    detail: 'high',
    plaque: '保和殿',
    variant: 'imperial',
  },
  {
    id: 'qianqinggong',
    name: '乾清宫',
    en: 'Palace of Heavenly Purity',
    x: 0,
    z: -238,
    width: 40,
    depth: 20,
    eaveHeight: 13.5,
    lowerEaveHeight: 7.9,
    roofRise: 6.7,
    roof: 'hip',
    doubleEave: true,
    baseY: 2.4,
    baseHeight: 0.8,
    bays: 9,
    plaque: '乾清宫',
    detail: 'high',
    variant: 'imperial',
  },
  {
    id: 'jiaotaidian',
    name: '交泰殿',
    en: 'Hall of Union',
    x: 0,
    z: -286,
    width: 17,
    depth: 17,
    eaveHeight: 8.2,
    roofRise: 8.2,
    roof: 'pyramid',
    baseY: 1.6,
    baseHeight: 0.8,
    bays: 3,
    detail: 'high',
    plaque: '交泰殿',
    variant: 'imperial',
  },
  {
    id: 'kunninggong',
    name: '坤宁宫',
    en: 'Palace of Earthly Tranquility',
    x: 0,
    z: -334,
    width: 34,
    depth: 20,
    eaveHeight: 12.8,
    lowerEaveHeight: 7.5,
    roofRise: 6.4,
    roof: 'hip',
    doubleEave: true,
    baseY: 2.2,
    baseHeight: 0.8,
    bays: 9,
    plaque: '坤宁宫',
    detail: 'high',
    variant: 'imperial',
  },
  {
    id: 'qinandian',
    name: '钦安殿',
    en: 'Hall of Imperial Peace',
    x: 0,
    z: -414,
    width: 22,
    depth: 15,
    eaveHeight: 9.1,
    lowerEaveHeight: 6.0,
    roofRise: 5.0,
    roof: 'flatHip',
    doubleEave: true,
    baseY: 1.2,
    baseHeight: 0.9,
    bays: 5,
    plaque: '钦安殿',
    detail: 'high',
    variant: 'garden',
  },
];

/** Special pavilions (garden and Wumen towers are rendered separately). */
export const PAVILIONS: PavilionDef[] = [
  {
    id: 'wanchunting',
    name: '万春亭',
    x: -34,
    z: -421,
    size: 12,
    height: 8.8,
    baseHeight: 1.2,
    doubleEave: true,
    roof: 'pyramid',
  },
  {
    id: 'qianqiuting',
    name: '千秋亭',
    x: 34,
    z: -421,
    size: 12,
    height: 8.8,
    baseHeight: 1.2,
    doubleEave: true,
    roof: 'pyramid',
  },
  {
    id: 'fubiting',
    name: '浮碧亭',
    x: -77,
    z: -398,
    size: 7,
    height: 6.8,
    baseHeight: 0.8,
    roof: 'pyramid',
  },
  {
    id: 'chengruiting',
    name: '澄瑞亭',
    x: 77,
    z: -398,
    size: 7,
    height: 6.8,
    baseHeight: 0.8,
    roof: 'pyramid',
  },
];

export const GATE = {
  wumen: { x: 0, z: 418, width: 96, depth: 38, height: 12.6 },
  shenwumen: { x: 0, z: -452, width: 66, depth: 28, height: 11.8 },
  taihemen: { x: 0, z: 282, width: 46, depth: 20, platform: 2.2 },
  qianqingmen: { x: 0, z: -168, width: 34, depth: 15, platform: 1.4 },
  kunningmen: { x: 0, z: -376, width: 24, depth: 10, platform: 0.8 },
};

export const TERRACE = {
  lower: { minX: -64, maxX: 64, minZ: -92, maxZ: 162, height: 2.6 },
  middle: { minX: -60, maxX: 60, minZ: -88, maxZ: 159, height: 5.2 },
  upper: { minX: -56, maxX: 56, minZ: -84, maxZ: 156, height: 7.8 },
  frontStair: { minX: -18, maxX: 18, lowZ: 172, highZ: 156, lowY: 0, highY: 7.8 },
  rearStair: { minX: -9, maxX: 9, lowZ: -106, highZ: -84, lowY: 0, highY: 7.8 },
};

export const TAIHEMEN_PLATFORM = { minX: -28, maxX: 28, minZ: GATE.taihemen.z-14, maxZ: GATE.taihemen.z+14, height: 2.2 };
export const QIANQINGMEN_PLATFORM = { minX: -19, maxX: 19, minZ: -176, maxZ: -160, height: 1.4 };

export const REAR_PLATFORMS = {
  qianqing: { minX: -30, maxX: 30, minZ: -253, maxZ: -219, height: 2.4 },
  jiaotai: { minX: -14, maxX: 14, minZ: -295, maxZ: -277, height: 1.6 },
  kunning: { minX: -28, maxX: 28, minZ: -350, maxZ: -318, height: 2.2 },
  qinan: { minX: -17, maxX: 17, minZ: -424, maxZ: -404, height: 1.2 },
};

export const SIDE_COURTYARDS: CourtyardDef[] = [
  // East, inner row
  { id: 'jingrengong', name: '景仁宫', en: 'Palace of Great Benevolence', x: 188, z: -222, width: 64, depth: 64, roof: 'xieshan', hallWidth: 27, hallDepth: 14, hallHeight: 7.2, plaque: '景仁宫', treeSeed: 11 },
  { id: 'chengqiangong', name: '承乾宫', en: 'Palace of Heavenly Favour', x: 188, z: -295, width: 64, depth: 58, roof: 'hip', hallWidth: 29, hallDepth: 15, hallHeight: 7.5, plaque: '承乾宫', treeSeed: 12 },
  { id: 'zhongcuigong', name: '钟粹宫', en: 'Palace of Accumulated Purity', x: 188, z: -361, width: 64, depth: 50, roof: 'xieshan', hallWidth: 25, hallDepth: 13, hallHeight: 6.8, plaque: '钟粹宫', treeSeed: 13 },
  // East, outer row
  { id: 'yanxigong', name: '延禧宫', en: 'Palace of Prolonged Happiness', x: 287, z: -222, width: 74, depth: 64, roof: 'gable', hallWidth: 28, hallDepth: 14, hallHeight: 6.9, special: 'yanxi-ruin', plaque: '延禧宫', treeSeed: 21 },
  { id: 'yonghegong', name: '永和宫', en: 'Palace of Eternal Harmony', x: 287, z: -295, width: 74, depth: 58, roof: 'xieshan', hallWidth: 31, hallDepth: 15, hallHeight: 7.4, plaque: '永和宫', treeSeed: 22 },
  { id: 'jingyanggong', name: '景阳宫', en: 'Palace of Great Brilliance', x: 287, z: -361, width: 74, depth: 50, roof: 'hip', hallWidth: 26, hallDepth: 13, hallHeight: 6.6, plaque: '景阳宫', treeSeed: 23 },
  // West, inner row
  { id: 'yongshougong', name: '永寿宫', en: 'Palace of Eternal Longevity', x: -188, z: -222, width: 64, depth: 64, roof: 'hip', hallWidth: 28, hallDepth: 14, hallHeight: 7.3, plaque: '永寿宫', treeSeed: 31 },
  { id: 'yikungong', name: '翊坤宫', en: 'Palace of Earthly Honour', x: -188, z: -295, width: 64, depth: 58, roof: 'xieshan', hallWidth: 29, hallDepth: 15, hallHeight: 7.5, plaque: '翊坤宫', treeSeed: 32 },
  { id: 'chuxiugong', name: '储秀宫', en: 'Palace of Gathered Elegance', x: -188, z: -361, width: 64, depth: 50, roof: 'hip', hallWidth: 27, hallDepth: 13, hallHeight: 7.1, special: 'chuxiu', plaque: '储秀宫', treeSeed: 33 },
  // West, outer row
  { id: 'taijidian', name: '太极殿', en: 'Hall of the Supreme Ultimate', x: -287, z: -222, width: 74, depth: 64, roof: 'hip', hallWidth: 30, hallDepth: 14, hallHeight: 7.2, plaque: '太极殿', treeSeed: 41 },
  { id: 'changchungong', name: '长春宫', en: 'Palace of Eternal Spring', x: -287, z: -295, width: 74, depth: 58, roof: 'xieshan', hallWidth: 29, hallDepth: 15, hallHeight: 7.1, plaque: '长春宫', treeSeed: 42 },
  { id: 'xianfugong', name: '咸福宫', en: 'Palace of Universal Happiness', x: -287, z: -361, width: 74, depth: 50, roof: 'gable', hallWidth: 26, hallDepth: 13, hallHeight: 6.7, plaque: '咸福宫', treeSeed: 43 },
];

/** Distinctive courtyards outside the standard six-palace grid. */
export const SPECIAL_COURTYARDS: CourtyardDef[] = [
  {
    id: 'yangxindian',
    name: '养心殿',
    en: 'Hall of Mental Cultivation',
    x: -130,
    z: -201,
    width: 50,
    depth: 48,
    roof: 'xieshan',
    hallWidth: 27,
    hallDepth: 14,
    hallHeight: 7.6,
    gateWidth: 5,
    gateHeight: 4.6,
    plaque: '养心殿',
    treeSeed: 55,
    variant: 'imperial',
  },
  {
    id: 'ningshougong',
    name: '宁寿宫',
    en: 'Palace of Tranquil Longevity',
    x: 281,
    z: -128,
    width: 112,
    depth: 60,
    roof: 'xieshan',
    hallWidth: 38,
    hallDepth: 18,
    hallHeight: 8.8,
    gateWidth: 9,
    gateHeight: 5.8,
    plaque: '宁寿宫',
    treeSeed: 61,
    variant: 'imperial',
  },
];

export const SIDE_HALL_RENDER = {
  innerWallHeight: 6.5,
  gateHeight: 5.2,
};

export function courtyardMainHall(c: CourtyardDef): HallDef {
  return {
    id: `${c.id}-main`,
    name: c.name,
    en: c.en,
    x: c.x,
    z: c.z - c.depth / 2 + 16,
    width: c.hallWidth,
    depth: c.hallDepth,
    eaveHeight: c.hallHeight,
    roofRise: c.roof === 'gable' ? 4.1 : c.roof === 'xieshan' ? 4.5 : 4.8,
    roof: c.roof,
    baseY: 0.85,
    baseHeight: 0.85,
    bays: c.hallWidth > 28 ? 7 : 5,
    plaque: c.plaque ?? c.name,
    detail: 'medium',
    variant: c.variant ?? 'residential',
  };
}

export function courtyardSideHall(c: CourtyardDef, side: -1 | 1): HallDef {
  return {
    id: `${c.id}-side-${side > 0 ? 'e' : 'w'}`,
    name: side > 0 ? '东配殿' : '西配殿',
    x: c.x + side * (c.width / 2 - 10),
    z: c.z + 4,
    width: 10,
    depth: Math.min(26, c.depth - 24),
    eaveHeight: 4.8,
    roofRise: 2.4,
    roof: 'gable',
    baseY: 0.55,
    baseHeight: 0.55,
    bays: 3,
    detail: 'low',
    variant: 'residential',
  };
}

/** Walls with door gaps. Used by both renderer and collision builder. */
export const WALLS: WallDef[] = [
  // Outer south wall, interrupted by the Meridian Gate.
  { x: -198, z: 448, width: 300, depth: 6.2, height: 10.4, crenellated: true },
  { x: 198, z: 448, width: 300, depth: 6.2, height: 10.4, crenellated: true },
  // Outer north wall, interrupted by the Gate of Divine Prowess.
  { x: -213, z: -452, width: 270, depth: 6.2, height: 10.4, crenellated: true },
  { x: 213, z: -452, width: 270, depth: 6.2, height: 10.4, crenellated: true },
  { x: -55.5, z: -452, width: 45, depth: 6.2, height: 10.4, crenellated: true },
  { x: 55.5, z: -452, width: 45, depth: 6.2, height: 10.4, crenellated: true },
  // East and west walls. The 30 m gate courts are filled below.
  { x: 348, z: 186, width: 6.2, depth: 516, height: 10.4, crenellated: true },
  { x: 348, z: -250, width: 6.2, depth: 404, height: 10.4, crenellated: true },
  { x: -348, z: 186, width: 6.2, depth: 516, height: 10.4, crenellated: true },
  { x: -348, z: -250, width: 6.2, depth: 404, height: 10.4, crenellated: true },
  // Wall between outer and inner courts, with main and side gates.
  { x: -61.5, z: -164, width: 79, depth: 5.5, height: 7.6 },
  { x: 61.5, z: -164, width: 79, depth: 5.5, height: 7.6 },
  { x: -148, z: -164, width: 31, depth: 5.5, height: 7.2 },
  { x: 148, z: -164, width: 31, depth: 5.5, height: 7.2 },
  // Enclosure around the three rear palaces. Gaps at the transverse gates.
  { x: -108, z: -254, width: 4.6, depth: 176, height: 7.2, gap: { axis: 'z', from: -322, to: -310 } },
  { x: 108, z: -254, width: 4.6, depth: 176, height: 7.2, gap: { axis: 'z', from: -322, to: -310 } },
  // Garden enclosure.
  { x: -59.5, z: -378, width: 97, depth: 4.6, height: 6.9 },
  { x: 59.5, z: -378, width: 97, depth: 4.6, height: 6.9 },
  { x: -108, z: -386, width: 4.6, depth: 22, height: 6.9 },
  { x: 108, z: -386, width: 4.6, depth: 22, height: 6.9 },
];

/** Long covered galleries along the outer court. */
export const GALLERIES: { x: number; z: number; length: number; rotation: number; side: -1 | 1 }[] = [
  { x: -177, z: 302, length: 174, rotation: Math.PI / 2, side: 1 },
  { x: 177, z: 302, length: 174, rotation: Math.PI / 2, side: -1 },
  { x: -167, z: 174, length: 40, rotation: Math.PI / 2, side: 1 },
  { x: 167, z: 174, length: 40, rotation: Math.PI / 2, side: -1 },
];

