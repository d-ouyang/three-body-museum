// Assembled layout of the Pluto monument, in model units (proportions only,
// no metric meaning). +x runs along the tunnel, +y is up, +z faces the viewer.
// The ground surface is y = 0; the monolith stands on it and everything below
// is underground.

// 02 冥王星地表：白色着陆场（“球”字右上的点）中的一块地表切片，中央开孔通向坡道
export const GROUND = {
  x: [-1.6, 1.9], z: [-0.85, 0.85], top: 0, bottom: -0.1,
  hole: { x: [-1.08, -0.655], z: [-0.085, 0.085] }
};

// 01 黑色方碑：下部是扁狭的过渡舱腔体，上部为实心
export const MONO = {
  x: [-1.27, -0.63], z: [-0.11, 0.11], top: 1.25, cavity: 0.34, wall: 0.025,
  door: { x: [-1.23, -1.1], top: 0.24 }, slide: 0.13,
  wheel: { x: -0.95, y: 0.14, r: 0.045 }
};
export const MONO_CENTER = (MONO.x[0] + MONO.x[1]) / 2;

// 03 坡道：45° 向右下，从方碑腔体通到隧洞左端
export const RAMP = { start: [-1.08, 0], drop: 0.78, inner: 0.06, height: 0.18, wall: 0.025 };
export const RAMP_LENGTH = RAMP.drop * Math.SQRT2;
export const AIRLOCK = { x: [-1.245, -1.08], partition: -1.08 };

// 04 刻字隧洞：拱顶隧洞沿 x 延伸，两端各有端墙
export const TUNNEL = {
  x: [-0.25, 1.45], endWall: 0.08, floor: -0.78, base: -0.85, spring: -0.56, inner: 0.2, outer: 0.27
};

// 05 十万年灯：后壁 4 盏、前壁 3 盏擎火炬之手，隧洞尽头是供电机房
export const LAMPS = {
  back: [0.0, 0.4, 0.8, 1.25], front: [0.2, 0.6, 1.0], arm: -0.62
};
export const PLANT = { x: [1.53, 1.86], y: [-0.85, -0.44], z: [-0.3, 0.3] };

// 06 守墓人的座位
export const SEAT = { x: [0.98, 1.12], z: -0.2 };

// Lamp head (light source) positions, shared by the shader and the effects.
export function lampHeads() {
  const heads = [];
  for (const x of LAMPS.back) heads.push([x, -0.495, -0.145]);
  for (const x of LAMPS.front) heads.push([x, -0.495, 0.145]);
  return heads;
}

// Point lights for the warm lamp pass: the seven torch lamps, the airlock's
// small ceiling lamp and the dim lamps along the ramp.
export function lightPoints() {
  const [x0, y0] = RAMP.start;
  const ramp = [0.3, 0.7].map(t => {
    const u = t * RAMP_LENGTH, v = RAMP.height - 0.02;
    return [x0 + (u + v) * Math.SQRT1_2, y0 + (v - u) * Math.SQRT1_2, 0];
  });
  return [...lampHeads(), [-1.165, 0.3, 0], ...ramp];
}
