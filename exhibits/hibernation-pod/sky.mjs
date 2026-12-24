// Deterministic, build-time clinical light chamber. The same ice-white softbox
// palette used by optics.mjs is baked into an offline JPEG; no runtime requests.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width = 2048, height = 1280) {
  let seed = 50421;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const noise = createNoise2D(random);
  const data = Buffer.alloc(width * height * 4);
  const gauss = x => Math.exp(-x * x);
  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1), p = (y * width + x) * 4;
      const broad = noise(u * 3.2, v * 2.4) * .62 + noise(u * 9.1 + 7, v * 7.3) * .27 + noise(u * 28, v * 23) * .11;
      const ambient = gauss((u - .52) / .48) * gauss((v - .38) / .44);
      const ceiling = gauss((v - .025) / .105) * gauss((u - .49) / .34);
      const floor = gauss((u - .52) / .32) * gauss((v - .77) / .16);
      const horizon = gauss((v - .655) * 145) * gauss((u - .51) / .54);
      const columns = gauss((u - .18) * 520) + gauss((u - .82) * 520);
      const panel = columns * gauss((v - .36) / .34);
      const upperPanels = (gauss((u - .34) / .075) + gauss((u - .64) / .075)) * gauss((v - .065) / .025);
      const grain = (random() - .5) * .8;
      data[p] = 2.2 + v * 2.2 + ambient * 3 + ceiling * 8.5 + floor * 5.5 + horizon * 1.4 + panel * 3 + upperPanels * 15 + broad * 1.1 + grain;
      data[p + 1] = 5.5 + v * 5.5 + ambient * 7 + ceiling * 13 + floor * 20 + horizon * 5.8 + panel * 8 + upperPanels * 20 + broad * 2.2 + grain;
      data[p + 2] = 9 + v * 8 + ambient * 11 + ceiling * 17 + floor * 29 + horizon * 9 + panel * 12 + upperPanels * 24 + broad * 3.4 + grain;
      data[p + 3] = 255;
    }
  }
  return jpeg.encode({ data, width, height }, 90).data;
}
