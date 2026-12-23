import { Vector3 } from 'three';
import { ARM, ORBIT, PLINTH, RELAY, TX, VITALS, WATCH, bombAt } from './layout.mjs';
import { V, paint, workshop } from './kit.mjs';

// 01 手腕监测器：人台左腕上的黑色加厚表，剖开能看见电路板与传感器
export function watch() {
  const kit = workshop();
  const { box, slab, post, hoop, ball, spin, mesh } = kit;
  const { x, z } = ARM;
  // Nearly cylindrical forearm, wrist slightly thinner, then a simplified palm.
  spin([
    [ARM.r[0] * 1.08, ARM.base[0]],
    [ARM.r[0], ARM.base[1] + 0.04],
    [ARM.r[0] * 0.96, (ARM.base[1] + ARM.wrist[0]) / 2],
    [ARM.r[1], ARM.wrist[0]],
    [ARM.r[1] * 0.9, ARM.wrist[1]]
  ], paint.skin, { x, z, segments: 28 });
  ball(V(x, ARM.palm, z), 0.075, paint.skin, [0.9, 1.15, 0.72], 16);
  post(x, z, ARM.base[0] - 0.05, ARM.base[0], 0.13, 0.12, paint.gun, 20);

  const { y } = WATCH;
  const [cw, ch, cd] = WATCH.case;
  slab(V(WATCH.x, y, WATCH.z), cw, ch, cd, paint.black, { round: 0.035 });
  slab(V(WATCH.x, y, WATCH.z + cd * 0.38), WATCH.face[0], WATCH.face[1], 0.018, paint.face, { round: 0.018 });
  box(WATCH.x + cw * 0.54, y + 0.02, WATCH.z, 0.035, 0.045, 0.045, paint.steel);
  hoop(V(WATCH.x, y, WATCH.z + 0.02), new Vector3(0, 0, 1), Math.max(WATCH.face[0], WATCH.face[1]) * 0.62, 0.016, paint.steel, 36, 8);
  // Strap wrapping the wrist
  hoop(V(x, y - 0.14, z), new Vector3(1, 0, 0), ARM.r[1] + 0.014, 0.02, paint.strap, 28, 8);
  hoop(V(x, y + 0.14, z), new Vector3(1, 0, 0), ARM.r[1] * 0.98 + 0.012, 0.018, paint.strap, 28, 8);
  box(WATCH.x, y - ch * 0.52, WATCH.z, 0.08, 0.1, 0.04, paint.strap);
  box(WATCH.x, y + ch * 0.52, WATCH.z, 0.08, 0.1, 0.04, paint.strap);
  // Internals behind the face: board, sensor pads, battery
  box(WATCH.x, y, WATCH.z - 0.01, cw * 0.68, ch * 0.58, 0.022, paint.board);
  ball(V(WATCH.x - 0.05, y + 0.04, WATCH.z + 0.012), 0.02, paint.copper, [1, 1, 0.4], 12);
  ball(V(WATCH.x + 0.05, y + 0.04, WATCH.z + 0.012), 0.02, paint.copper, [1, 1, 0.4], 12);
  box(WATCH.x, y - 0.07, WATCH.z, 0.09, 0.045, 0.028, paint.gun);
  ball(V(WATCH.x + cw * 0.28, y + ch * 0.28, WATCH.z + cd * 0.42), 0.012, paint.lamp, [1, 1, 1], 10);
  return mesh();
}

// 02 生命体征台：倾斜屏幕与三路读数窗
export function vitals() {
  const { slab, post, box, ball, mesh } = workshop();
  const { x, y, z, w, h, d, tilt } = VITALS;
  post(x, z - 0.04, PLINTH.y1, y - h * 0.42, 0.05, 0.04, paint.gun, 16);
  slab(V(x, y, z), w, h, d, paint.dark, { round: 0.03, tilt });
  slab(V(x, y + 0.01, z + 0.03), w * 0.86, h * 0.7, 0.02, paint.screen, { round: 0.02, tilt });
  box(x - w * 0.28, y - h * 0.38, z + 0.02, 0.08, 0.04, 0.03, paint.lamp);
  box(x, y - h * 0.38, z + 0.02, 0.08, 0.04, 0.03, paint.gold);
  box(x + w * 0.28, y - h * 0.38, z + 0.02, 0.08, 0.04, 0.03, paint.steel);
  ball(V(x + w * 0.42, y + h * 0.38, z), 0.018, paint.lamp, [1, 1, 1], 10);
  return mesh();
}

// 03 信号发射器：盒体、桅杆与朝向链路的抛物面天线
export function transmitter() {
  const { box, post, strut, ball, hoop, dish, mesh } = workshop();
  const { x, y, z, dish: radius } = TX;
  box(x, y - 0.14, z, 0.2, 0.14, 0.16, paint.gun);
  box(x, y - 0.06, z + 0.04, 0.14, 0.035, 0.08, paint.lamp);
  post(x, z, y - 0.06, y + 0.22, 0.016, 0.012, paint.steel, 12);
  dish(V(x + 0.04, y + 0.2, z + 0.02), radius, paint.steel, 28);
  ball(V(x + 0.04 + radius * 0.55, y + 0.2, z + 0.02), 0.022, paint.lamp, [1, 1, 1], 12);
  hoop(V(x + 0.04, y + 0.2, z + 0.02), new Vector3(1, 0, 0), radius * 0.98, 0.008, paint.copper, 28, 6);
  strut(V(WATCH.x + 0.14, WATCH.y - 0.1, WATCH.z), V(x - 0.1, y - 0.14, z), 0.012, paint.dark, 8);
  return mesh();
}

// 04 太空链路节点：三枚加固体，剖开露出芯核
export function relays() {
  const { ball, hoop, strut, box, mesh } = workshop();
  const [a, b, c] = RELAY.nodes;
  for (const n of RELAY.nodes) {
    ball(V(n.x, n.y, n.z), n.r, paint.steel, [1, 1.05, 1], 22);
    hoop(V(n.x, n.y, n.z), new Vector3(0.2, 1, 0.15), n.r * 1.08, 0.012, paint.gun, 28, 8);
    ball(V(n.x, n.y, n.z), n.r * 0.42, paint.copper, [1, 1, 1], 14);
    box(n.x, n.y - n.r * 0.95, n.z, 0.08, 0.04, 0.08, paint.lamp);
  }
  strut(V(a.x, a.y, a.z), V(b.x, b.y, b.z), 0.012, paint.dark, 8);
  strut(V(b.x, b.y, b.z), V(c.x, c.y, c.z), 0.012, paint.dark, 8);
  strut(V(TX.x + 0.04, TX.y + 0.2, TX.z + 0.02), V(a.x, a.y, a.z), 0.01, paint.dark, 8);
  return mesh();
}

// 05 日轨核弹示意：太阳、轨道环与一圈缩小的油膜弹
export function solar() {
  const { ball, hoop, post, strut, mesh } = workshop();
  const { x, y, z, sun, ring, bomb } = ORBIT;
  post(x, z, PLINTH.y1, y - ring - 0.04, 0.03, 0.02, paint.gun, 12);
  ball(V(x, y, z), sun, paint.sun, [1, 1, 1], 28);
  hoop(V(x, y, z), new Vector3(0, 0, 1), ring, 0.012, paint.gold, 72, 8);
  hoop(V(x, y, z), new Vector3(0, 0, 1), ring * 0.72, 0.006, paint.gold, 48, 6);
  for (let i = 0; i < ORBIT.count; i++) {
    const [bx, by, bz] = bombAt(i);
    ball(V(bx, by, bz), bomb, paint.film, [1, 1, 1], 14);
    ball(V(bx, by, bz), bomb * 0.45, paint.core, [1.4, 0.7, 0.7], 10);
  }
  const first = bombAt(0);
  const c = RELAY.nodes[2];
  strut(V(c.x, c.y, c.z), V(first[0], first[1], first[2]), 0.01, paint.dark, 8);
  return mesh();
}

// 06 展台：长条基座、腕托与太阳支架的落脚
export function plinth() {
  const { box, slab, post, mesh } = workshop();
  const { y0, y1, x0, x1, z0, z1 } = PLINTH;
  slab(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), x1 - x0, y1 - y0, z1 - z0, paint.plinth, { round: 0.04 });
  box((x0 + x1) / 2, y1 + 0.008, (z0 + z1) / 2, x1 - x0 - 0.08, 0.012, z1 - z0 - 0.08, paint.dark);
  post(ARM.x, ARM.z, y1, ARM.base[0], 0.14, 0.13, paint.gun, 20);
  box(0.78, y1 + 0.02, -0.08, 0.16, 0.03, 0.16, paint.gun);
  return mesh();
}
