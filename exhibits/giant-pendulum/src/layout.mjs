// 同人复原：原著只说双塔“有埃菲尔铁塔那么高”、摆锤“足有一艘潜水艇那么大”，
// 模型单位只确定比例，不对应任何具体米数。
// 天桥沿 x 轴横跨两塔，摆锤在 y–z 平面内绕 x 轴摆动；+y 向上，地面 y = 0。

// 两级石台阶：下层为台基，上层托起双塔与中央机房。
export const PLINTH = { x: 1.5, z: 1.05, low: 0.05, top: 0.1 };
// 中央机房：四壁围合，顶面就是观测平台。
export const HALL = { x: 0.62, z: 0.88, wall: 0.04, floor: 0.1, ceiling: 0.28, deck: 0.31 };

// 金属高塔：四条外凸的塔腿自 y = PLINTH.top 收向塔顶。
export const TOWER = { x: 1.0, foot: 0.62, crown: 0.13, base: 0.1, top: 2.5, levels: 12 };
export function towerHalf(y) {
  const t = Math.min(1, Math.max(0, (y - TOWER.base) / (TOWER.top - TOWER.base)));
  return TOWER.crown / 2 + (TOWER.foot / 2 - TOWER.crown / 2) * Math.pow(1 - t, 1.9);
}

// 天桥：上下弦杆间的箱形桁架，中部向下挂出摆轴支座。
export const BRIDGE = { span: 1.08, low: 2.52, high: 2.68, depth: 0.08 };
export const PIVOT = { y: 2.44 };

// 镜面摆锤：沿摆动方向（z）拉长的流线体。
export const BOB = { y: 0.7, length: 0.56, radius: 0.22 };
export const CABLE = PIVOT.y - BOB.y;

// 高架绞车：立在摆动平面的后方，细缆从吊臂端头垂下。
export const WINCH = { z: -2.2, top: 1.75, sheave: [2.0, -1.9], hook: 1.6 };

// 朝歌石摆对照模型：放在台基左前方的展台上。
export const STONE = { x: -2.05, z: 0.95, pivot: 0.92, bob: 0.27, gap: 0.24 };

// 摆幅：摆锤从绞车一侧的高处释放，再升到另一侧同样的高度。
export const AMPLITUDE = 0.85;
