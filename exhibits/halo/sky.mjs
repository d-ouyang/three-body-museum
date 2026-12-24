// Deterministic offline galactic plate. Its blue-black field and warm/cold star
// palette are mirrored by the low-light-speed wake in src/effects.mjs.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width = 3072, height = 1920) {
  let seed = 39060;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = createNoise2D(random);
  const pixels = new Float32Array(width * height * 3);
  const bell = x => Math.exp(-x * x);
  function dust(x, y, layers = 6) {
    let value = 0, weight = .53;
    for (let i = 0; i < layers; i++) {
      value += noise(x, y) * weight;
      const nx = 1.72 * x + 1.13 * y + 31.7;
      y = 1.72 * y - 1.13 * x + 17.1;
      x = nx;
      weight *= .55;
    }
    return value;
  }
  const axis = (x, y) => .66 - .49 * x - y + .055 * noise(x * 3.3, y * 3.3);
  for (let py = 0, ptr = 0; py < height; py++) {
    const y = py / height;
    for (let px = 0; px < width; px++) {
      const x = px / width, d = axis(x, y);
      const field = noise(x * 5.1 - 2.3, y * 3.2 + 1.7);
      const broad = bell(d * 2.55), fine = bell(d * 8.4 + field * .28);
      const grain = dust(x * 5.2 + field * .31, y * 3.2 + 4.1, 7);
      const curl = Math.abs(dust(x * 8.1 + grain, y * 5.3 + field * .22, 6));
      const veil = Math.pow(Math.max(0, .48 + grain * .56 + curl * .74), 2.55);
      const light = (broad * 4.4 + fine * 10.2) * veil;
      const remote = bell((x - .77) * 3.1) * bell((y - .32) * 3.7);
      const speck = random() * 1.6 - .8;
      pixels[ptr++] = 1.7 + speck + light * .40 + remote * .28;
      pixels[ptr++] = 3.8 + speck + light * .67 + remote * .52;
      pixels[ptr++] = 9.2 + speck + light * 1.03 + remote * .94;
    }
  }
  function star(x, y, size, flux, red, blue, diffraction = false) {
    const radius = Math.ceil(size * (diffraction ? 10 : size < 1.1 ? 2 : 5));
    for (let j = Math.max(0, Math.floor(y - radius)); j < Math.min(height, y + radius + 1); j++) {
      const dy = (j - y) / size;
      for (let i = Math.max(0, Math.floor(x - radius)); i < Math.min(width, x + radius + 1); i++) {
        const dx = (i - x) / size, d = dx * dx + dy * dy;
        let light = Math.exp(-d * 1.65);
        if (size > 1.1) light += Math.exp(-d * .095) * .065;
        if (diffraction) {
          light += (bell(dx * 3.9) + bell(dy * 3.9)) * Math.exp(-.35 * Math.sqrt(d)) * .43;
          light += .045 * Math.exp(-d * .033);
        }
        const p = (j * width + i) * 3;
        pixels[p] += light * flux * red;
        pixels[p + 1] += light * flux;
        pixels[p + 2] += light * flux * blue;
      }
    }
  }
  const scale = width / 2600;
  for (let i = 0; i < 13800; i++) {
    const x = random(), y = random();
    if (i > 5200 && Math.abs(axis(x, y)) > .23 * random()) continue;
    const bright = random() ** 8, temp = random();
    star(x * width, y * height, scale * (.42 + bright * .9 + random() * .18),
      20 + 84 * random() ** 2 + 96 * bright,
      temp < .18 ? 1.13 : .78 + temp * .16,
      temp < .18 ? .82 : 1.02 + temp * .18);
  }
  for (const [x, y, r, warm] of [
    [.18, .16, 1.5, false], [.73, .12, 1.8, false], [.86, .68, 1.6, true],
    [.39, .77, 1.4, true], [.09, .81, 1.6, false], [.61, .47, 1.9, false],
    [.92, .31, 1.3, true], [.29, .39, 1.5, false], [.52, .89, 1.4, false]
  ]) star(x * width, y * height, r * scale, 265, warm ? 1.12 : .78, warm ? .83 : 1.16, true);

  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < pixels.length; i += 3) {
    data[j++] = Math.max(0, Math.min(255, pixels[i]));
    data[j++] = Math.max(0, Math.min(255, pixels[i + 1]));
    data[j++] = Math.max(0, Math.min(255, pixels[i + 2]));
    data[j++] = 255;
  }
  return jpeg.encode({ data, width, height }, 91).data;
}
