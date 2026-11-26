// From zghstart/digital-forbidden-city (MIT). See ../CREDITS.md.
import * as THREE from "three";
export type RoofShape = 'hip' | 'xieshan' | 'pyramid' | 'gable' | 'flatHip';

export interface CurvedRoofOptions {
  width: number;
  depth: number;
  rise: number;
  shape: RoofShape;
  upturn?: number;
  segmentsX?: number;
  segmentsZ?: number;
  uvUnit?: number;
}

export interface CurvedRoofData {
  geometry: THREE.BufferGeometry;
  halfWidth: number;
  halfDepth: number;
  ridgeHalf: number;
  rise: number;
  upturn: number;
  heightAt: (x: number, z: number) => number;
}

/**
 * Generates a subtly concave Chinese hip / pyramid roof surface with lifted eaves.
 * X runs across the ridge, Z runs down the slope, Y is up.
 */
export function createCurvedRoofGeometry(options: CurvedRoofOptions): CurvedRoofData {
  const {
    width,
    depth,
    rise,
    shape,
    upturn = Math.min(0.85, rise * 0.1),
    segmentsX = Math.max(18, Math.round(width * 0.55)),
    segmentsZ = Math.max(14, Math.round(depth * 0.55)),
    uvUnit = 3.2,
  } = options;
  const halfWidth = width / 2;
  const halfDepth = depth / 2;
  const ridgeHalf =
    shape === 'pyramid' ? 0 : shape === 'xieshan' ? halfWidth * 0.58 : Math.max(halfWidth * 0.08, halfWidth - halfDepth);

  const heightAt = (x: number, z: number) => {
    const u = Math.abs(x) / halfWidth;
    const v = Math.abs(z) / halfDepth;
    let edge = 0;
    if (shape === 'gable') {
      edge = v;
    } else if (shape === 'pyramid') {
      edge = Math.max(u, v);
    } else {
      const ridgeU = ridgeHalf / halfWidth;
      const end = u > ridgeU ? (u - ridgeU) / Math.max(0.0001, 1 - ridgeU) : 0;
      edge = Math.max(v, end);
    }
    const profile = Math.pow(Math.max(0, Math.min(1, edge)), 1.42);
    let h = rise * Math.pow(1 - profile, 1.42);
    // The upturned "flying eaves" are strongest at the four corners.
    const corner = Math.pow(u, 3.4) * Math.pow(v, 3.4);
    const lift = upturn * Math.pow(Math.max(0, Math.min(1, edge)), 8) * (0.38 + 1.5 * corner);
    // Roofs also lift slightly along the middle of the side eaves.
    if (shape !== 'pyramid') {
      h += upturn * 0.18 * Math.pow(v, 8) * Math.pow(1 - u, 1.2);
    }
    return h + lift;
  };

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segmentsX + 1;
  for (let iz = 0; iz <= segmentsZ; iz += 1) {
    const z = -halfDepth + (iz / segmentsZ) * depth;
    for (let ix = 0; ix <= segmentsX; ix += 1) {
      const x = -halfWidth + (ix / segmentsX) * width;
      const y = heightAt(x, z);
      positions.push(x, y, z);
      uvs.push(x / uvUnit, (z + halfDepth) / uvUnit);
    }
  }
  for (let iz = 0; iz < segmentsZ; iz += 1) {
    for (let ix = 0; ix < segmentsX; ix += 1) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return { geometry, halfWidth, halfDepth, ridgeHalf, rise, upturn, heightAt };
}

export function makeHipRidgeGeometry(data: CurvedRoofData): THREE.BufferGeometry[] {
  const { halfWidth, halfDepth, ridgeHalf, rise, heightAt } = data;
  const tubes: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      const steps = 12;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const x = sx * (halfWidth + (ridgeHalf - halfWidth) * t);
        const z = sz * halfDepth * (1 - t);
        const y = heightAt(x, z) + 0.12;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.TubeGeometry(curve, 22, 0.17, 5, false);
      tubes.push(tube);
    }
  }
  return tubes;
}

