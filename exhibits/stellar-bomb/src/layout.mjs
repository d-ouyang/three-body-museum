// Model units fix proportions only. The novel gives the bomb cylinder as five
// metres long and one and a half across; the size of the oil-film sphere is
// never stated, so FILM.radius is a fan choice.
// The sphere's spin axis is +y: the plasma engine sits on the lower pole, the
// cradle receiver on the upper pole, and the release arm grips from -x.

export const FILM = { radius: 1 };
export const CASING = { radius: 0.2, half: 0.66, dome: 0.08 };
export const CORE = { shells: [0.15, 0.1, 0.05], primary: 0.43, trigger: 0.1, disc: 0.27 };
export const ENGINE = { rod: -0.66, collar: -0.985, body: -1.02, throat: -1.14, exit: -1.3 };
export const RECEIVER = { rod: 0.66, collar: 0.985, mast: 1.16 };
export const ARM = {
  palm: -1.32, grip: 30 * Math.PI / 180, knuckle: [-1.2, 0.52],
  fingers: [90, 210, 330].map(d => d * Math.PI / 180),
  wrist: -1.6, elbow: [-2.35, -0.3], end: [-2.55, -0.95]
};
