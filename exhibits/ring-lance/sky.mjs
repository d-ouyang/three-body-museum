// Deterministic offline galactic plate for ring-lance: a cold steel-blue dust
// band crossed by a faint crimson lane, matching the Asia Fleet livery.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width = 3072, height = 1920) {
  let seed = 42042;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noise = createNoise2D(random);
  const pixels = new Float32Array(width * height * 3);
  const bell = x => Math.exp(-x * x);
  function dust(x, y, layers = 6) {
    let value = 0, weight = .52;
    for (let i = 0; i < layers; i++) {
      value += noise(x, y) * weight;
      const nx = 1.71 * x + 1.14 * y + 33.1;
      y = 1.71 * y - 1.14 * x + 18.7;
      x = nx;
      weight *= .55;
    }
    return value;
  }
  const axis = (x, y) => .72 - .56 * x - y + .06 * noise(x * 3.2, y * 3.2);
  for (let py = 0, ptr = 0; py < height; py++) {
    const y = py / height;
    for (let px = 0; px < width; px++) {
      const x = px / width, d = axis(x, y);
      const field = noise(x * 5.2 - 1.9, y * 3.3 + 2.2);
      const broad = bell(d * 2.45), fine = bell(d * 8.1 + field * .27);
      const grain = dust(x * 5.1 + field * .32, y * 3.2 + 4.4, 7);
      const curl = Math.abs(dust(x * 8.3 + grain, y * 5.4 + field * .21, 6));
      const veil = Math.pow(Math.max(0, .5 + grain * .55 + curl * .72), 2.45);
      const light = (broad * 4.6 + fine * 10.4) * veil;
      const ember = bell((x - .16) * 3.2) * bell((y - .72) * 3.6);
      const remote = bell((x - .8) * 3.0) * bell((y - .26) * 3.6);
      const speck = random() * 1.7 - .85;
      pixels[ptr++] = 1.9 + speck + light * .46 + ember * .46 + remote * .22;
      pixels[ptr++] = 4.2 + speck + light * .72 + ember * .14 + remote * .5;
      pixels[ptr++] = 10.4 + speck + light * 1.04 + ember * .1 + remote * .98;
    }
  }
  function star(x, y, size, flux, red, blue, diffraction = false) {
    const radius = Math.ceil(size * (diffraction ? 10 : size < 1.1 ? 2 : 5));
    for (let j = Math.max(0, Math.floor(y - radius)); j < Math.min(height, y + radius + 1); j++) {
      const dy = (j - y) / size;
      for (let i = Math.max(0, Math.floor(x - radius)); i < Math.min(width, x + radius + 1); i++) {
        const dx = (i - x) / size, d = dx * dx + dy * dy;
        let light = Math.exp(-d * 1.65);
        if (size > 1.1) light += Math.exp(-d * .095) * .07;
        if (diffraction) {
          light += (bell(dx * 3.85) + bell(dy * 3.85)) * Math.exp(-.35 * Math.sqrt(d)) * .45;
          light += .05 * Math.exp(-d * .033);
        }
        const p = (j * width + i) * 3;
        pixels[p] += light * flux * red;
        pixels[p + 1] += light * flux;
        pixels[p + 2] += light * flux * blue;
      }
    }
  }
  const scale = width / 2600;
  for (let i = 0; i < 14800; i++) {
    const x = random(), y = random();
    if (i > 5400 && Math.abs(axis(x, y)) > .22 * random()) continue;
    const bright = random() ** 8, temp = random();
    star(x * width, y * height, scale * (.42 + bright * .9 + random() * .18),
      22 + 88 * random() ** 2 + 100 * bright,
      temp < .2 ? 1.16 : .78 + temp * .16,
      temp < .2 ? .8 : 1.02 + temp * .18);
  }
  for (const [x, y, r, warm] of [
    [.14, .2, 1.6, false], [.74, .14, 1.9, false], [.88, .72, 1.6, true],
    [.36, .78, 1.5, true], [.08, .82, 1.6, false], [.62, .46, 1.9, false],
    [.93, .34, 1.35, true], [.27, .4, 1.55, false], [.51, .9, 1.4, false], [.42, .12, 1.3, true]
  ]) star(x * width, y * height, r * scale, 268, warm ? 1.15 : .78, warm ? .8 : 1.17, true);

  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < pixels.length; i += 3) {
    data[j++] = Math.max(0, Math.min(255, pixels[i]));
    data[j++] = Math.max(0, Math.min(255, pixels[i + 1]));
    data[j++] = Math.max(0, Math.min(255, pixels[i + 2]));
    data[j++] = 255;
  }
  return jpeg.encode({ data, width, height }, 90).data;
}
