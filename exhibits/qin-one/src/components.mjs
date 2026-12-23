import { Vector3 } from 'three';
import {
  BOARD, BUS, CPU_BLOCKS, CROWD, DINGS, DISK, DISPLAY, LANES, LANE_HALF, MEMORY, PAD, PYRAMID, TOP
} from './layout.mjs';
import { paint, workshop } from './workshop.mjs';

// 每个构建函数返回 { body, proxies, crowds }：
// body 为合并后的静态几何；proxies 为人群上方的拾取包围盒 [x0, x1, y0, y1, z0, z1]；
// crowds 为实例化人群 { kind: 'soldier' | 'scribe' | 'rider', items: [{ x, y, z, role, u, v, size }] }。
// role：0 CPU 门电路士兵，1 内存旗手，2 显示阵列，3 外存抄写员，4 总线轻骑兵，5 金字塔传令合唱。

const ROLE = { cpu: 0, memory: 1, display: 2, scribe: 3, rider: 4, choir: 5 };

function pad(kit, proxies, x0, x1, z0, z1, mat) {
  kit.block(x0, x1, 0, PAD, z0, z1, mat);
  proxies.push([x0, x1, PAD, CROWD, z0, z1]);
}

// 规则网格，返回网格点中心。
function grid(x0, x1, z0, z1, step) {
  const nx = Math.max(1, Math.floor((x1 - x0) / step)), nz = Math.max(1, Math.floor((z1 - z0) / step));
  const ox = x0 + (x1 - x0 - (nx - 1) * step) / 2, oz = z0 + (z1 - z0 - (nz - 1) * step) / 2;
  const points = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) points.push([ox + i * step, oz + j * step, i, j, nx, nz]);
  return points;
}

// 01 金字塔观礼台：四级阶梯金字塔、正面大台阶、塔顶平台的四尊青铜大鼎、天文仪器、
// 四位观看者与展开的“秦1.0”纸卷；底层内部是门廊与大殿；正面台阶平台站满传令的士兵。
export function pyramid() {
  const kit = workshop();
  const proxies = [], choir = [];
  const zc = PYRAMID.z, tiers = PYRAMID.tiers;
  const profile = [[0, 0]];
  let last = 0;
  for (const [half, top] of tiers) {
    profile.push([half * Math.SQRT2, last], [half * Math.SQRT2, top]);
    last = top;
  }
  profile.push([0, last]);
  kit.spin(profile, 4, paint.stone, { z: zc, turn: Math.PI / 4, faceted: true });
  // 每级台阶边沿压一道深色石条，强调阶梯轮廓。
  tiers.forEach(([half, top]) => {
    for (const s of [-1, 1]) {
      kit.block(-half - 0.004, half + 0.004, top - 0.01, top, zc + s * half - 0.004, zc + s * half + 0.004, paint.stoneDark);
      kit.block(s * half - 0.004, s * half + 0.004, top - 0.01, top, zc - half, zc + half, paint.stoneDark);
    }
  });

  // 正面大台阶：从地面登上塔顶平台。
  const front = zc + tiers[0][0], landing = zc + tiers[3][0];
  const steps = 22;
  for (let k = 0; k < steps; k++) {
    const za = front - (k + 1) / steps * (front - landing), zb = front - k / steps * (front - landing);
    const yb = (k + 1) / steps * TOP;
    kit.block(-0.042, 0.042, Math.max(0, yb - 0.04), yb, za, zb + 0.004, paint.stoneDark);
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const half = tiers[k][0], top = tiers[k][1];
      kit.block(s * 0.042 - 0.006, s * 0.042 + 0.006, top - 0.03, top + 0.012, zc + half - 0.02, zc + half + 0.004, paint.wall);
    }
  }

  // 门廊与大殿：空腔法线朝内，剖切后露出殿内。
  const { hall, hallway } = PYRAMID;
  kit.block(-hall.x, hall.x, hall.y[0], hall.y[1], hall.z[0], hall.z[1], paint.wall, true);
  kit.block(-hallway.x, hallway.x, hallway.y[0], hallway.y[1], hallway.z[0], hallway.z[1], paint.wall, true);
  kit.block(-hallway.x, hallway.x, hallway.y[0], hallway.y[1], front + 0.0005, front + 0.0015, paint.dark);
  kit.block(-0.03, 0.03, hall.y[0], hall.y[0] + 0.0015, hall.z[0] + 0.03, hall.z[1], paint.red);
  kit.block(-0.045, 0.045, hall.y[0], hall.y[0] + 0.014, hall.z[0] + 0.004, hall.z[0] + 0.05, paint.lacquer);
  kit.block(-0.02, 0.02, hall.y[0] + 0.014, hall.y[0] + 0.05, hall.z[0] + 0.006, hall.z[0] + 0.016, paint.red);
  for (const s of [-1, 1]) {
    for (const z of [-1.72, -1.62, -1.52]) kit.column(s * 0.1, hall.y[0], hall.y[1], z, 0.008, 0.008, paint.red, 8);
  }
  figure(kit, 0, hall.y[0], -1.6, paint.lacquer, 1.1);

  // 塔顶平台：四角青铜大鼎（原著）、天文仪器、四位观看者。
  kit.block(-0.13, 0.13, TOP, TOP + 0.005, zc - 0.13, zc + 0.13, paint.stoneDark);
  const deck = TOP + 0.005;
  for (const [dx, dz] of DINGS) ding(kit, dx, deck, zc + dz);
  for (const r of [0.026, 0.022]) {
    kit.hoop(new Vector3(-0.045, deck + 0.05, zc - 0.06), new Vector3(0.3, 0.2, 1), r, 0.0018, paint.bronze);
    kit.hoop(new Vector3(-0.045, deck + 0.05, zc - 0.06), new Vector3(1, 0.4, 0.1), r, 0.0018, paint.bronze);
  }
  kit.column(-0.045, deck, deck + 0.026, zc - 0.06, 0.006, 0.004, paint.bronze, 8);
  kit.ball(-0.045, deck + 0.05, zc - 0.06, 0.006, paint.verdigris, 8);
  kit.strut(new Vector3(0.03, deck + 0.04, zc - 0.03), new Vector3(0.075, deck + 0.07, zc - 0.09), 0.006, paint.bronze, 10);
  for (const [dx, dz] of [[-0.012, 0.01], [0.012, 0.01], [0, -0.014]]) {
    kit.strut(new Vector3(0.05 + dx, deck, zc - 0.06 + dz), new Vector3(0.052, deck + 0.052, zc - 0.06), 0.0016, paint.desk, 4);
  }
  // 秦始皇（黑衣、拖地长剑）、牛顿（白假发）、冯·诺伊曼（深色西装）、汪淼（灰衣）。
  const row = zc + 0.075;
  figure(kit, -0.006, deck, row, paint.lacquer, 1.15);
  kit.block(0.004, 0.0055, deck, deck + 0.0015, row - 0.004, row + 0.03, paint.bronze);
  figure(kit, -0.04, deck, row + 0.004, paint.coat, 1, paint.white);
  figure(kit, 0.03, deck, row + 0.004, paint.robe, 1);
  figure(kit, 0.06, deck, row - 0.01, paint.stoneDark, 0.95);
  kit.block(-0.085, -0.05, deck + 0.004, deck + 0.04, row + 0.012, row + 0.0135, paint.paper);
  kit.block(-0.087, -0.083, deck, deck + 0.042, row + 0.011, row + 0.015, paint.desk);
  kit.block(-0.052, -0.048, deck, deck + 0.042, row + 0.011, row + 0.015, paint.desk);

  // 面向方阵的台阶平台上站满传令士兵（原著：坡墙上的士兵合唱传令）。
  for (let k = 0; k < 3; k++) {
    const outer = tiers[k][0], inner = tiers[k + 1][0], y = tiers[k][1];
    const zs = [zc + inner + 0.018, zc + (inner + outer) / 2 + 0.008];
    for (const z of zs) {
      for (let x = -outer + 0.02; x <= outer - 0.02; x += 0.022) {
        if (Math.abs(x) < 0.06) continue;
        choir.push({ x, y, z, role: ROLE.choir, u: (x + outer) / (2 * outer), v: k });
      }
    }
    proxies.push([-outer, outer, y, y + CROWD, zc + inner, zc + outer]);
  }
  return { body: kit.mesh(), proxies, crowds: [{ kind: 'soldier', items: choir }] };
}

function figure(kit, x, y, z, robe, size = 1, hair = paint.skin) {
  kit.column(x, y, y + 0.022 * size, z, 0.0065 * size, 0.004 * size, robe, 8);
  kit.ball(x, y + 0.026 * size, z, 0.0042 * size, paint.skin, 8);
  if (hair !== paint.skin) kit.ball(x, y + 0.0275 * size, z - 0.001, 0.0045 * size, hair, 8);
}

function ding(kit, x, y, z) {
  for (let k = 0; k < 3; k++) {
    const a = k / 3 * Math.PI * 2 + 0.4;
    kit.column(x + Math.cos(a) * 0.009, y, y + 0.012, z + Math.sin(a) * 0.009, 0.0022, 0.0028, paint.bronze, 6);
  }
  const bowl = [[0, 0.01], [0.011, 0.011], [0.016, 0.016], [0.017, 0.028], [0.0155, 0.029], [0.0155, 0.026], [0, 0.026]];
  kit.spin(bowl.map(([r, h]) => [r, y + h]), 16, paint.bronze, { x, z });
  for (const s of [-1, 1]) kit.box(x + s * 0.012, y + 0.033, z, 0.003, 0.009, 0.007, paint.bronze);
  kit.spin([[0, y + 0.0262], [0.0145, y + 0.0262], [0, y + 0.0272]], 12, paint.ember, { x, z });
}

// 02 显示阵列：离金字塔最近，最前一排是绿色大旗构成的进度条，其余各排举起状态旗。
export function display() {
  const kit = workshop();
  const proxies = [], items = [];
  const [x0, x1] = DISPLAY.x, [z0, z1] = DISPLAY.z;
  pad(kit, proxies, x0, x1, z0, z1, paint.pad);
  for (const s of [-1, 1]) {
    kit.block(x0 - 0.01, x1 + 0.01, 0, 0.012, (s < 0 ? z0 : z1) - 0.006, (s < 0 ? z0 : z1) + 0.006, paint.curb);
    const x = s < 0 ? x0 - 0.02 : x1 + 0.02;
    kit.column(x, 0, 0.09, z0 + 0.03, 0.003, 0.0025, paint.pole, 6);
    kit.block(x - (s < 0 ? 0 : 0.04), x + (s < 0 ? 0.04 : 0), 0.06, 0.088, z0 + 0.03, z0 + 0.032, paint.red);
  }
  const rows = 5;
  for (let j = 0; j < rows; j++) {
    const z = z0 + 0.03 + j * (z1 - z0 - 0.05) / (rows - 1);
    const step = j === 0 ? 0.03 : 0.024;
    for (let x = x0 + 0.02; x <= x1 - 0.015; x += step) {
      items.push({ x, y: PAD, z, role: ROLE.display, u: (x - x0) / (x1 - x0), v: j, size: j === 0 ? 1.45 : 1 });
    }
  }
  return { body: kit.mesh(), proxies, crowds: [{ kind: 'soldier', items }] };
}

// 03 CPU 核心区：最精锐的五个军团，按“入1、入2、出”三人一组排成门电路三角阵。
export function cpu() {
  const kit = workshop();
  const proxies = [], items = [];
  CPU_BLOCKS.forEach((block, b) => {
    const [x0, x1] = block.x, [z0, z1] = block.z;
    pad(kit, proxies, x0, x1, z0, z1, paint.padCpu);
    for (const z of [z0, z1]) kit.block(x0, x1, 0, 0.011, z - 0.003, z + 0.003, paint.curb);
    for (const x of [x0, x1]) kit.block(x - 0.003, x + 0.003, 0, 0.011, z0, z1, paint.curb);
    const lines = b === 2 || b === 3;
    if (lines) {
      // 寄存器与堆栈：一排排并行的位线，每 8 人一个字。
      for (const [x, z, i, j] of grid(x0 + 0.015, x1 - 0.015, z0 + 0.015, z1 - 0.015, 0.0205)) {
        if (j % 3 === 2 || i % 9 === 8) continue;
        items.push({ x, y: PAD, z, role: ROLE.cpu, u: b, v: 0 });
      }
    } else {
      for (const [x, z, i, j] of grid(x0 + 0.01, x1 - 0.01, z0 + 0.01, z1 - 0.01, 0.046)) {
        const flip = (i + j) % 2 ? 1 : -1;
        items.push({ x: x - 0.011, y: PAD, z: z + 0.009 * flip, role: ROLE.cpu, u: b, v: 0 });
        items.push({ x: x + 0.011, y: PAD, z: z + 0.009 * flip, role: ROLE.cpu, u: b, v: 0 });
        items.push({ x, y: PAD, z: z - 0.011 * flip, role: ROLE.cpu, u: b, v: 1 });
      }
    }
  });
  return { body: kit.mesh(), proxies, crowds: [{ kind: 'soldier', items }] };
}

// 04 系统总线与主板地基：整块夯土地基、贯穿阵列的总线大道与路肩、分向各模块的支线、
// 方阵外围的土垣，以及在总线上待命的轻骑兵。
export function bus() {
  const kit = workshop();
  const proxies = [], riders = [];
  const H = BOARD.half, I = BOARD.inner;
  kit.block(-H, H, -BOARD.depth, 0, -H, H, paint.earth);
  for (const s of [-1, 1]) {
    kit.block(-H, H, 0, 0.014, s > 0 ? I + 0.02 : -H, s > 0 ? H : -I - 0.02, paint.loam);
    kit.block(s > 0 ? I + 0.02 : -H, s > 0 ? H : -I - 0.02, 0, 0.014, -I - 0.02, I + 0.02, paint.loam);
  }
  kit.block(-BUS.half, BUS.half, 0, 0.003, BUS.z0, BUS.z1, paint.road);
  for (const s of [-1, 1]) kit.block(s * BUS.half - 0.005, s * BUS.half + 0.005, 0, 0.009, BUS.z0, BUS.z1, paint.curb);
  for (const z of LANES) {
    for (const s of [-1, 1]) {
      const a = s * (BUS.half + 0.005), b = s * I;
      kit.block(Math.min(a, b), Math.max(a, b), 0, 0.0022, z - LANE_HALF + 0.008, z + LANE_HALF - 0.008, paint.road);
    }
  }
  // 自由地带里刻出的细回路线：主板的“印痕”。
  const traces = [
    [-1.16, -0.55, -0.82], [0.55, 1.16, -0.82], [-0.52, -0.08, 0.5], [0.08, 0.52, 0.5],
    [-0.52, -0.08, -0.7], [0.08, 0.52, -0.7], [-0.52, -0.08, 0.8], [0.08, 0.52, 0.8]
  ];
  for (const [x0, x1, z] of traces) kit.block(x0, x1, 0, 0.0016, z - 0.004, z + 0.004, paint.trace);
  for (const x of [-0.56, -0.3, 0.3, 0.56]) kit.block(x - 0.004, x + 0.004, 0, 0.0016, -0.86, -0.64, paint.trace);
  for (const x of [-0.56, 0.56]) kit.block(x - 0.004, x + 0.004, 0, 0.0016, 0.46, 0.86, paint.trace);
  proxies.push([-BUS.half, BUS.half, 0.003, 0.04, BUS.z0, BUS.z1]);
  const count = 26;
  for (const s of [-1, 1]) {
    for (let k = 0; k < count; k++) {
      const u = (k + (s > 0 ? 0.5 : 0)) / count;
      riders.push({ x: s * 0.024, y: 0.003, z: BUS.z0 + u * (BUS.z1 - BUS.z0), role: ROLE.rider, u, v: s, turn: s > 0 ? 0 : Math.PI });
    }
  }
  return { body: kit.mesh(), proxies, crowds: [{ kind: 'rider', items: riders }] };
}

// 05 内存阵列：CPU 外围整齐的方块阵，每人手持多种颜色的旗帜。
export function memory() {
  const kit = workshop();
  const proxies = [], items = [];
  for (const s of [-1, 1]) {
    const xs = [[MEMORY.x[0], MEMORY.split - 0.015], [MEMORY.split + 0.015, MEMORY.x[1]]];
    for (const [a, b] of xs) {
      const x0 = s > 0 ? a : -b, x1 = s > 0 ? b : -a;
      for (const [z0, z1] of MEMORY.z) {
        pad(kit, proxies, x0, x1, z0, z1, paint.padMem);
        for (const [x, z, i, j] of grid(x0 + 0.008, x1 - 0.008, z0 + 0.008, z1 - 0.008, 0.0215)) {
          items.push({ x, y: PAD, z, role: ROLE.memory, u: i, v: j });
        }
      }
    }
  }
  return { body: kit.mesh(), proxies, crowds: [{ kind: 'soldier', items }] };
}

// 06 外存“硬盘”：最远处三排长案，三百万名识字的人伏案记录运算结果。
export function disk() {
  const kit = workshop();
  const proxies = [], items = [];
  const [x0, x1] = DISK.x, [z0, z1] = DISK.z;
  pad(kit, proxies, x0, x1, z0, z1, paint.padDisk);
  for (let r = 0; r < DISK.rows; r++) {
    const z = z0 + 0.03 + r * (z1 - z0 - 0.06) / (DISK.rows - 1);
    kit.block(x0 + 0.01, x1 - 0.01, PAD, PAD + 0.011, z + 0.004, z + 0.016, paint.desk);
    for (let x = x0 + 0.02; x <= x1 - 0.02; x += 0.024) {
      if (Math.abs(x) < 0.012) continue;
      items.push({ x, y: PAD, z: z - 0.004, role: ROLE.scribe, u: (x - x0) / (x1 - x0), v: r });
    }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) kit.block(s * 1.165 - 0.008, s * 1.165 + 0.008, PAD, PAD + 0.008 + k * 0.007, z0 + 0.03 + k * 0.06, z0 + 0.05 + k * 0.06, paint.paper);
  }
  return { body: kit.mesh(), proxies, crowds: [{ kind: 'scribe', items }] };
}

export const builders = [pyramid, display, cpu, bus, memory, disk];
