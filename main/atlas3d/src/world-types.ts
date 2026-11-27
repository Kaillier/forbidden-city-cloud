export type RoofKind = 'hip' | 'xieshan' | 'pyramid' | 'gable' | 'flatHip';

export interface HallDef {
  id: string;
  name: string;
  en?: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Height of the eave above the building's own stone base. */
  eaveHeight: number;
  /** Eave height of the lower roof when this is a double-eave hall. */
  lowerEaveHeight?: number;
  /** Vertical rise from eave to the main ridge / apex. */
  roofRise: number;
  roof: RoofKind;
  doubleEave?: boolean;
  /** World-space elevation of the ground the hall stands on. */
  baseY?: number;
  baseHeight?: number;
  bays?: number;
  detail?: 'high' | 'medium' | 'low';
  plaque?: string;
  closed?: boolean;
  variant?: 'imperial' | 'residential' | 'garden' | 'gate';
}

export interface PavilionDef {
  id: string;
  name: string;
  x: number;
  z: number;
  size: number;
  height: number;
  baseHeight?: number;
  doubleEave?: boolean;
  roof?: RoofKind;
}

export interface CourtyardDef {
  id: string;
  name: string;
  en: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  roof: RoofKind;
  hallWidth: number;
  hallDepth: number;
  hallHeight: number;
  mainBase?: number;
  gateWidth?: number;
  gateHeight?: number;
  treeSeed?: number;
  variant?: 'imperial' | 'residential' | 'garden';
  special?: 'yanxi-ruin' | 'chuxiu';
  plaque?: string;
  wallHeight?: number;
}

export interface WallDef {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  /** Optional gap in the wall for a doorway. */
  gap?: { axis: 'x' | 'z'; from: number; to: number };
  crenellated?: boolean;
  gate?: { id: string; name: string; height?: number };
}

export interface Collider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

export interface WalkSurface {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface RampSurface {
  minX: number;
  maxX: number;
  /** z coordinate at the low edge */
  lowZ: number;
  /** z coordinate at the high edge */
  highZ: number;
  lowY: number;
  highY: number;
}

export interface SiteInfo {
  id: string;
  name: string;
  en: string;
  category: 'gate' | 'hall' | 'garden' | 'tower' | 'courtyard';
  x: number;
  z: number;
  /** point used for map travel and proximity */
  arrival: [number, number];
  yaw: number;
  trigger: [number, number];
  triggerRadius: number;
  short: string;
  history: string;
  architecture: string[];
  events: string[];
  speculative?: string;
  image?: { src: string; alt: string; credit: string; source: string; license: string };
  sources: { label: string; url: string }[];
  narration?: string;
}
