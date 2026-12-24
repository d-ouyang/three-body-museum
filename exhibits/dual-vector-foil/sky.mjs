// Deterministic deep-space plate, baked at build time. A cold galactic veil,
// restrained violet dust and three magnitudes of stars share the hull's light.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width = 2560, height = 1600) {
  let seed = 852052;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = createNoise2D(random);
  const pixels = new Float32Array(width * height * 3);
  const bell = x => Math.exp(-x * x);
  function dust(x, y, layers = 7) {
    let v = 0, weight = .53;
    for (let i = 0; i < layers; i++) {
      v += weight * noise(x, y);
      const nx = 1.68 * x + 1.21 * y + 31;
      y = 1.68 * y - 1.21 * x + 17;
      x = nx;
      weight *= .54;
    }
    return v;
  }
  const axis = (x, y) => .82 - .68 * x - y + .055 * noise(x * 3.2, y * 3.2);
  for (let py = 0, ptr = 0; py < height; py++) {
    const y = py / height;
    for (let px = 0; px < width; px++) {
      const x = px / width, d = axis(x, y), dx = x * 5.2, dy = y * 3.25;
      const field = noise(dx - 2, dy), broad = bell(d * 2.55), fine = bell(8.5 * d + field * .32);
      const grain = dust(dx + field * .36, dy + 3.7, 8);
      const curl = Math.abs(dust(dx * 1.65 + grain, dy * 1.7 + field * .3, 7));
      const veil = Math.pow(Math.max(0, .53 + grain * .55 + curl * .78), 2.5);
      const light = (broad * 5.1 + fine * 11.8) * veil;
      const remote = 7 * bell((x - .74) * 2.4) * bell((y - .37) * 2.9);
      const speck = random() * 1.7 - .85;
      pixels[ptr++] = 1.8 + speck + light * .43 + remote * .34;
      pixels[ptr++] = 4.1 + speck + light * .67 + remote * .7;
      pixels[ptr++] = 10.5 + speck + light * 1.04 + remote * 1.25;
    }
  }
  function star(x, y, size, flux, warm = 0, diffraction = false) {
    const radius = Math.ceil(size * (diffraction ? 10 : size < 1.1 ? 2 : 5));
    for (let j = Math.max(0, Math.floor(y - radius)); j < Math.min(height, y + radius + 1); j++) {
      const dy = (j - y) / size;
      for (let i = Math.max(0, Math.floor(x - radius)); i < Math.min(width, x + radius + 1); i++) {
        const dx = (i - x) / size, d = dx * dx + dy * dy;
        let l = Math.exp(-d * 1.65);
        if (size > 1.1) l += Math.exp(-d * .095) * .065;
        if (diffraction) l += (bell(dx * 3.9) + bell(dy * 3.9)) * Math.exp(-.35 * Math.sqrt(d)) * .46;
        const p = (j * width + i) * 3;
        pixels[p] += l * flux * (.92 + warm * .15);
        pixels[p + 1] += l * flux;
        pixels[p + 2] += l * flux * (1.08 - warm * .28);
      }
    }
  }
  const scale = width / 2400;
  for (let i = 0; i < 14500; i++) {
    const x = random(), y = random();
    if (i > 4800 && Math.abs(axis(x, y)) > .22 * random()) continue;
    const m = random() ** 8, s = random(), temp = random() < .15 ? 1 : -.25;
    star(x * width, y * height, scale * (.4 + m * .86 + s * .2), 20 + 94 * s * s + 112 * m, temp);
  }
  for (const [x, y, r, warm] of [[.18,.16,1.4,-.2],[.86,.15,1.8,.5],[.73,.71,1.9,-.3],[.39,.79,1.4,.1],
    [.09,.68,1.5,-.2],[.61,.22,1.35,.4],[.94,.55,1.3,-.3],[.31,.36,1.6,.1],[.52,.49,1.6,-.2]]) {
    star(x * width, y * height, r * scale, 260, warm, true);
  }
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < pixels.length; i += 3) {
    data[j++] = Math.min(255, Math.max(0, pixels[i]));
    data[j++] = Math.min(255, Math.max(0, pixels[i + 1]));
    data[j++] = Math.min(255, Math.max(0, pixels[i + 2]));
    data[j++] = 255;
  }
  return jpeg.encode({ data, width, height }, 93).data;
}
