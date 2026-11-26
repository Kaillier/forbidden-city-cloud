import * as T from 'three';

// Bake daylight and cloud bands once so the sky costs one draw per view.
export function makeDaySky() {
  const sheet = document.createElement('canvas');
  sheet.width = 1024;
  sheet.height = 384;
  const ctx = sheet.getContext('2d');
  const pixels = ctx.createImageData(sheet.width, sheet.height);
  const noise = new Float32Array(128 * 128);
  let seed = 73;
  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed / 4294967296;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = x => x * x * (3 - 2 * x);
  function sample(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const u = smooth(x - ix), v = smooth(y - iy);
    const read = (a, b) => noise[((b & 127) << 7) + (a & 127)];
    return mix(mix(read(ix, iy), read(ix + 1, iy), u), mix(read(ix, iy + 1), read(ix + 1, iy + 1), u), v);
  }
  for (let y = 0; y < sheet.height; y++) {
    const altitude = Math.cos(y / (sheet.height - 1) * Math.PI);
    const h = Math.max(0, altitude);
    const blend = Math.pow(h, .53);
    const horizon = [229, 224, 204], zenith = [76, 132, 166];
    const base = horizon.map((v, i) => mix(v, zenith[i], blend));
    const radius = Math.sqrt(1 - h * h) / (h + .15);
    for (let x = 0; x < sheet.width; x++) {
      const angle = 2 * Math.PI * x / sheet.width;
      const u = radius * Math.cos(angle) * 2.3 + 42, v = radius * Math.sin(angle) * 4.2 + 16;
      const n = sample(u, v) * .55 + sample(u * 2, v * 2) * .26 + sample(u * 4, v * 4) * .13 + sample(u * 8, v * 8) * .06;
      const cloud = smooth(T.MathUtils.clamp((n - .48) * 2.8, 0, 1)) * Math.min(1, h * 13) * .64;
      const p = (y * sheet.width + x) * 4;
      for (let c = 0; c < 3; c++) pixels.data[p + c] = mix(base[c], 248 - 4 * c, cloud);
      pixels.data[p + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  const sky = new T.Mesh(new T.SphereGeometry(1280, 48, 24), new T.MeshBasicMaterial({
    map: texture, side: T.BackSide, depthWrite: false, fog: false
  }));
  sky.renderOrder = -1;
  return sky;
}
