// Segmented diagram: a real elevator rail runs for more than thirty thousand
// kilometres and is less than a metre wide, so model units only fix the
// arrangement and map to no metric figure. +y points away from Earth.

// 01 海上基点：浮岛圆盘、环岛楼群与金字塔形基座。
export const ISLAND = {
  deck: -1.66, keel: -1.78, radius: 0.76, sea: -1.705, seaOuter: 0.9,
  city: [0.55, 0.72],
  pyramid: { base: 0.36, top: 0.075, low: -1.66, high: -1.22 },
  floors: [-1.58, -1.49, -1.4, -1.31]
};

// 02 导轨：扁平长带，宽面朝 ±z，薄边朝 ±x；运载舱挂在 +x 一侧。
export const RAIL = {
  low: -1.24, high: 1.1, half: 0.008, width: 0.05,
  breaks: [-0.98, -0.02],
  lamps: Array.from({ length: 9 }, (_, k) => -1.1 + k * 0.155)
};

// 03 运载舱：竖立的胶囊，四层，经夹轮挂在导轨侧面。
export const CAR = { x: 0.155, rest: -0.5, radius: 0.12, height: 0.38, floors: 4 };
// 上升路线（运载舱中心）：从基座上方到终端站框架之内。
export const CLIMB = { bottom: -1.0, top: 0.22, cycle: 16 };

// 04 同步轨道终端站：中心大厅、八道同心环、五根辐条与进站框架。
export const TERMINAL = {
  y: 0.55, hub: 0.19, hubLow: 0.44, hubHigh: 0.67,
  rings: Array.from({ length: 8 }, (_, k) => ({ r: 0.27 + k * 0.096, tube: 0.017 + k * 0.0022 })),
  spokes: 5, frame: { half: 0.31, low: 0.1, high: 0.43 }
};

// 05 配重站（黄河站）：车轮形空间站与顶部电磁发射导轨。
export const COUNTER = { y: 1.05, wheel: 0.44, tube: 0.052, hub: 0.09, spokes: 6, launcher: 1.4 };
