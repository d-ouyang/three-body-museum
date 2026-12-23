// The sky plate is baked once, not recomputed on the viewer's animation thread.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width = 3072, height = 1920) {
  let seed = 190314;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = createNoise2D(random);
  const pixels = new Float32Array(width * height * 3);
  const clamp = x => Math.max(0, Math.min(x, 1));
  const sq = x => x * x;
  const bell = x => Math.exp(-x * x);

  function dust(x, y, layers) {
    let v = 0, w = 0.51;
    for (let i = 0; i < layers; i++) {
      v += w * noise(x, y);
      const s = 1.73 * x + 1.16 * y;
      y = 1.73 * y - 1.16 * x + 15;
      x = s + 39;
      w *= 0.555;
    }
    return v;
  }

  // A dark, oblique band of dust behind the instrument, with two distinct
  // scales of structure. Bright stars are drawn separately, below.
  const axis = (x, y) => 0.93 - 0.87 * x - y + 0.055 * noise(x * 3.1, y * 3.1);
  for (let py = 0, ptr = 0; py < height; py++) {
    const y = py / height;
    for (let px = 0; px < width; px++) {
      const x = px / width;
      const d = axis(x, y);
      const dx = x * 5;
      const dy = y * 3.1;
      const field = noise(dx - 2, dy);
      const broad = bell(d * 2.7);
      const fine = bell(8 * d + field * 0.3);
      const grain = dust(dx + field * 0.35, dy + 3.7, 8);
      const curl = Math.abs(dust(dx * 1.6 + grain, dy * 1.7 + field * 0.28, 7));
      const veil = Math.pow(Math.max(0, 0.55 + grain * 0.58 + curl * 0.82), 2.45);
      const light = (broad * 6.8 + fine * 14.5) * veil;
      const core = 13 * bell((x - 0.68) * 2.55) * bell((y - 0.46) * 2.75);
      const speck = random() * 2.2 - 1.1;
      pixels[ptr++] = 2.2 + speck + 0.44 * core + light * (0.48 + 0.12 * field);
      pixels[ptr++] = 5.2 + speck + 0.86 * core + light * 0.76;
      pixels[ptr++] = 11.9 + speck + 1.45 * core + light * (1.05 - 0.07 * field);
    }
  }

  function star(x, y, size, flux, r, b, diffraction = false) {
    const radius = Math.ceil(size * (diffraction ? 10 : size < 1.1 ? 2 : 5));
    const fromX = Math.max(0, Math.floor(x - radius));
    const toX = Math.min(width, Math.ceil(x + radius + 1));
    for (let j = Math.max(0, Math.floor(y - radius)); j < Math.min(height, y + radius + 1); j++) {
      const dy = (j - y) / size;
      for (let i = fromX; i < toX; i++) {
        const dx = (i - x) / size;
        const d = dx * dx + dy * dy;
        let l = Math.exp(-d * 1.6);
        if (size > 1.1) l += Math.exp(-d * 0.095) * 0.073;
        if (diffraction) {
          l += (bell(dx * 3.8) + bell(dy * 3.8)) * Math.exp(-0.35 * Math.sqrt(d)) * 0.49;
          l += 0.065 * Math.exp(-d * 0.033);
        }
        const p = (j * width + i) * 3;
        pixels[p] += l * flux * r;
        pixels[p + 1] += l * flux;
        pixels[p + 2] += l * flux * b;
      }
    }
  }
  const scale = width / 2400;
  for (let i = 0; i < 15500; i++) {
    const x = random(), y = random();
    if (i > 4900 && Math.abs(axis(x, y)) > 0.21 * random()) continue;
    const m = random() ** 8;
    const s = random();
    const temp = random() < 0.16 ? -0.77 : random();
    star(x * width, y * height, scale * (0.43 + m * 0.84 + s * 0.22),
      23 + 104 * s * s + 101 * m, 0.91 - temp * 0.21, 1.03 + temp * 0.29);
  }
  for (const [x, y, r] of [[0.233, 0.12, 1.5], [0.87, 0.122, 1.8], [0.748, 0.695, 2.2],
    [0.417, 0.74, 1.5], [0.153, 0.802, 1.7], [0.678, 0.168, 1.5], [0.94, 0.575, 1.4],
    [0.331, 0.35, 1.9], [0.47, 0.28, 1.4], [0.55, 0.53, 1.9]]) {
    star(x * width, y * height, r * scale, 295, 0.77, 1.17, true);
  }

  // Light grazing a distant atmosphere. Sampling the cloud field in sqrt(depth)
  // compresses the features smoothly as they approach the limb.
  const horizon = x => 2.28 - Math.sqrt(2.176 - sq((x - 1.104) * width / height));
  const dawn = 0.797;
  for (let i = 0; i < width; i++) {
    const x = i / width;
    if (x < 0.29) continue;
    const edge = horizon(x);
    const sunlight = bell((x - dawn) * 7.8);
    const glow = bell((x - dawn) * 2.83);
    for (let j = Math.max(0, Math.floor(height * (edge - 0.34))); j < height; j++) {
      const dist = j / height - edge;
      const p = (j * width + i) * 3;
      const air = Math.exp(-Math.abs(dist) * 210);
      const line = Math.exp(-Math.abs(dist) * 1600);
      const atm = (air * 43 + Math.exp(-Math.abs(dist) * 45) * 18 +
        11 * Math.exp(-Math.abs(dist) * 12)) * (0.55 * glow + sunlight);
      if (dist > 0) {
        const h = Math.sqrt(dist);
        const s = x * 8 + 2.9 * h;
        const t = h * 3.8 - 0.38 * s;
        const f = dust(s, t, 6);
        const cloud = Math.pow(clamp(0.41 + dust(s * 5 + f, t * 6, 7) * 0.52 + f * 0.6), 2.7);
        const ground = (0.4 + 1.2 * glow + sunlight * 0.23) *
          (8 + f * 6 + cloud * 72) * Math.exp(-21 * dist);
        pixels[p] = 2.6 + ground * 0.48;
        pixels[p + 1] = 5.1 + ground * 0.8;
        pixels[p + 2] = 10 + ground * 1.17;
      }
      const flare = 0.89 * bell((x - dawn) * 18) * bell(dist * 63);
      const sun = 0.63 * bell((x - dawn) * 300) * bell(dist * 290);
      const ray = line * (11 * glow + 66 * sunlight);
      pixels[p] += atm * 0.41 + ray + flare * 38 + sun * 175;
      pixels[p + 1] += atm * 0.91 + ray * 1.12 + flare * 52 + sun * 202;
      pixels[p + 2] += atm * 1.46 + ray * 1.28 + flare * 56 + sun * 244;
    }
  }
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < pixels.length; i += 3) {
    data[j++] = Math.min(255, pixels[i]);
    data[j++] = Math.min(255, pixels[i + 1]);
    data[j++] = Math.min(255, pixels[i + 2]);
    data[j++] = 255;
  }
  return jpeg.encode({ data, width, height }, 95).data;
}
