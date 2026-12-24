// Offline deep-space plate for Blue Space. No work is done on the animation thread.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width = 2048, height = 1280) {
  let seed = 220847;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const noise = createNoise2D(random);
  const pixels = new Float32Array(width * height * 3);
  const bell = x => Math.exp(-x * x);

  function dust(x, y, layers = 6) {
    let value = 0, weight = .53;
    for (let i = 0; i < layers; i++) {
      value += weight * noise(x, y);
      const next = 1.68 * x + 1.21 * y;
      y = 1.68 * y - 1.21 * x + 13;
      x = next + 37;
      weight *= .55;
    }
    return value;
  }

  // A restrained oblique dust lane: deep blue in the shadows, desaturated ice
  // and a trace of violet in the veil, leaving the central silhouette readable.
  const lane = (x, y) => .88 - .74 * x - y + .045 * noise(x * 3.2, y * 3.2);
  for (let py = 0, ptr = 0; py < height; py++) {
    const y = py / height;
    for (let px = 0; px < width; px++) {
      const x = px / width;
      const d = lane(x, y);
      const field = noise(x * 4.8 - 2, y * 3.2);
      const grain = dust(x * 5 + field * .32, y * 3.2 + 4.1, 7);
      const curl = Math.abs(dust(x * 8 + grain, y * 5.4 + field * .25, 6));
      const veil = Math.pow(Math.max(0, .49 + grain * .57 + curl * .70), 2.5);
      const light = (bell(d * 2.9) * 8.5 + bell(d * 9 + field * .25) * 17.) * veil;
      const remote = bell((x - .76) * 3.1) * bell((y - .30) * 3.8) * 4.5;
      const speck = random() * 1.5 - .75;
      pixels[ptr++] = 2.0 + speck + light * .40 + remote * .38;
      pixels[ptr++] = 5.0 + speck + light * .68 + remote * .58;
      pixels[ptr++] = 11.0 + speck + light * 1.04 + remote * 1.12;
    }
  }

  function star(x, y, size, flux, red, blue, diffraction = false) {
    const radius = Math.ceil(size * (diffraction ? 9 : size < 1.1 ? 2 : 5));
    for (let j = Math.max(0, Math.floor(y - radius)); j < Math.min(height, y + radius + 1); j++) {
      const dy = (j - y) / size;
      for (let i = Math.max(0, Math.floor(x - radius)); i < Math.min(width, x + radius + 1); i++) {
        const dx = (i - x) / size;
        const d = dx * dx + dy * dy;
        let light = Math.exp(-d * 1.65);
        if (size > 1.1) light += Math.exp(-d * .095) * .065;
        if (diffraction) {
          light += (bell(dx * 3.8) + bell(dy * 3.8)) * Math.exp(-.35 * Math.sqrt(d)) * .38;
          light += .045 * Math.exp(-d * .033);
        }
        const p = (j * width + i) * 3;
        pixels[p] += light * flux * red;
        pixels[p + 1] += light * flux;
        pixels[p + 2] += light * flux * blue;
      }
    }
  }

  const scale = width / 2400;
  for (let i = 0; i < 12500; i++) {
    const x = random(), y = random();
    if (i > 4600 && Math.abs(lane(x, y)) > .20 * random()) continue;
    const magnitude = random() ** 8;
    const sparkle = random();
    const temperature = random() < .17 ? -.72 : random();
    star(x * width, y * height, scale * (.45 + magnitude * .85 + sparkle * .20),
      21 + 92 * sparkle * sparkle + 94 * magnitude, .93 - temperature * .20, 1.02 + temperature * .26);
  }
  for (const [x, y, r] of [[.18, .16, 1.5], [.83, .13, 1.7], [.72, .72, 1.9], [.36, .79, 1.4], [.91, .48, 1.5]]) {
    star(x * width, y * height, r * scale, 245, .82, 1.14, true);
  }

  const data = Buffer.alloc(width * height * 4);
  for (let i = 0, j = 0; i < pixels.length; i += 3) {
    data[j++] = Math.max(0, Math.min(255, pixels[i]));
    data[j++] = Math.max(0, Math.min(255, pixels[i + 1]));
    data[j++] = Math.max(0, Math.min(255, pixels[i + 2]));
    data[j++] = 255;
  }
  return jpeg.encode({ data, width, height }, 92).data;
}
