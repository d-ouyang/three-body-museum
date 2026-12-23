// Fan reconstruction: the novel never describes the cradle hardware's shape
// or size. Model units only fix proportions and map to no metric figure.
// +y is up; the viewer looks from +z. The wrist monitor is enlarged so the
// rest of the chain can sit on the same plinth.

// 01 手腕监测器：加厚的黑色表壳戴在人台左腕上
export const WATCH = {
  x: -0.9, y: 0.5, z: 0.1,
  case: [0.32, 0.36, 0.15],
  face: [0.24, 0.26],
  strap: 0.09
};
export const ARM = {
  x: -0.9, z: 0.1,
  base: [-0.16, 0.0],
  wrist: [0.32, 0.44],
  palm: 0.56,
  r: [0.11, 0.085]
};

// 02 生命体征台：倾斜屏幕，显示心电、血压与体温
export const VITALS = {
  x: -0.32, y: 0.4, z: 0.18,
  w: 0.5, h: 0.38, d: 0.08, tilt: -0.38
};

// 03 信号发射器：监测仪旁的定向天线
export const TX = { x: 0.02, y: 0.46, z: 0.06, dish: 0.18 };

// 04 太空链路：三个加固体节点，剖视能看见内部
export const RELAY = {
  nodes: [
    { x: 0.28, y: 0.7, z: -0.04, r: 0.12 },
    { x: 0.46, y: 0.48, z: -0.1, r: 0.11 },
    { x: 0.3, y: 0.28, z: -0.02, r: 0.12 }
  ]
};

// 05 日轨核弹示意：太阳、轨道环与油膜弹
export const ORBIT = {
  x: 0.78, y: 0.5, z: -0.08,
  sun: 0.16, ring: 0.38, bomb: 0.028, count: 12
};

// 06 展台
export const PLINTH = { y0: -0.22, y1: -0.08, x0: -1.28, x1: 1.28, z0: -0.48, z1: 0.42 };

// Vertical section sweeps from in front of the watch to behind the plinth,
// and passes the watch centre exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.7 - slice * 1.2;
}

export const ANCHOR = [
  [WATCH.x, WATCH.y + 0.06, WATCH.z - 0.04],
  [VITALS.x, VITALS.y + 0.08, VITALS.z - 0.08],
  [TX.x, TX.y + 0.22, TX.z - 0.06],
  [RELAY.nodes[1].x, RELAY.nodes[1].y, RELAY.nodes[1].z - 0.04],
  [ORBIT.x, ORBIT.y + 0.04, ORBIT.z - 0.06],
  [0.05, PLINTH.y1, 0.08]
];

export function bombAt(i) {
  const a = (i / ORBIT.count) * Math.PI * 2 - Math.PI / 2;
  return [ORBIT.x + Math.cos(a) * ORBIT.ring, ORBIT.y + Math.sin(a) * ORBIT.ring, ORBIT.z];
}
