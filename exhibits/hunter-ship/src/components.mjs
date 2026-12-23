import { Vector3 } from 'three';
import { paint, workshop } from './kit.mjs';
import {
  CORE, DOCK, DOCK_FACE, NOZZLE, POD, VIEW_FACE, bary, faceCenter, faceNormal, tetraVertices
} from './layout.mjs';

const OUTER = tetraVertices(1);
const asV = p => new Vector3(...p);

function offsetOnFace(face, dist) {
  const c = asV(faceCenter(OUTER, face));
  const n = asV(faceNormal(OUTER, face));
  return c.addScaledVector(n, dist);
}

// 01 四面体舰壳：厚壁四面体、六条棱梁、观察缝、识别铭牌、舱内两把加速座椅与舱壁
export function hull() {
  const kit = workshop();
  const { tetraShell, strut, box, disc, hoop, mesh, outer } = kit;
  tetraShell([paint.hull, paint.hullB, paint.hullC, paint.hullD], paint.inner, paint.armor);
  const edges = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
  for (const [i, j] of edges) strut(outer[i], outer[j], 0.026, paint.edge, 7);
  for (const v of outer) kit.ball(v, 0.048, paint.plate, [1, 1, 1], 12);
  // Face panel seams so each triangular plate reads as a solid hull, not a flat card.
  for (let f = 0; f < 3; f++) {
    const a = bary(OUTER, f, 0.18, 0.18), b = bary(OUTER, f, 0.64, 0.18), c = bary(OUTER, f, 0.18, 0.64);
    const n = faceNormal(OUTER, f);
    const lift = p => [p[0] + n[0] * 0.006, p[1] + n[1] * 0.006, p[2] + n[2] * 0.006];
    strut(lift(a), lift(b), 0.006, paint.armor, 5);
    strut(lift(a), lift(c), 0.006, paint.armor, 5);
    strut(lift(b), lift(c), 0.006, paint.armor, 5);
  }

  const view = offsetOnFace(VIEW_FACE, 0.008);
  const vn = asV(faceNormal(OUTER, VIEW_FACE));
  disc(view.clone().addScaledVector(vn, 0.002), vn, 0.09, paint.glass, 20);
  hoop(view, vn, 0.1, 0.01, paint.plate, 24, 6);

  const plaque = asV(bary(OUTER, VIEW_FACE, 0.18, 0.18));
  box(plaque.x, plaque.y, plaque.z, 0.16, 0.05, 0.012, paint.plate);

  // Interior: two reclined acceleration seats and a narrow deck, no decoration.
  box(0.1, -0.16, -0.04, 0.22, 0.04, 0.16, paint.seat);
  box(-0.1, -0.16, -0.04, 0.22, 0.04, 0.16, paint.seat);
  box(0.1, -0.04, -0.1, 0.2, 0.2, 0.04, paint.seat);
  box(-0.1, -0.04, -0.1, 0.2, 0.2, 0.04, paint.seat);
  box(0, -0.22, 0.02, 0.42, 0.016, 0.32, paint.deck);
  for (const y of [0.08, 0.28]) {
    strut([-0.22, y, -0.08], [0.22, y, -0.08], 0.01, paint.gun, 6);
  }
  return mesh();
}

// 02 四人冬眠舱：四具胶囊舱占去大部分空间
export function pods() {
  const kit = workshop();
  const { barrel, hoop, ball, box, mesh } = kit;
  const spots = [[-0.16, 0.14], [0.16, 0.14], [-0.16, -0.14], [0.16, -0.14]];
  for (const [x, z] of spots) {
    barrel(POD.y - POD.length / 2, POD.y + POD.length / 2, POD.radius, POD.radius, paint.pod, 16, x, z, 'y');
    hoop([x, POD.y + POD.length / 2, z], [0, 1, 0], POD.radius, 0.012, paint.lock, 20, 6);
    hoop([x, POD.y - POD.length / 2, z], [0, 1, 0], POD.radius, 0.012, paint.lock, 20, 6);
    ball([x, POD.y + POD.length / 2, z], POD.radius * 0.92, paint.podGlass, [1, 0.55, 1], 14);
    box(x, POD.y + 0.02, z + POD.radius * 0.2, 0.08, 0.18, 0.04, paint.cryo);
  }
  box(0, POD.y - POD.length / 2 - 0.03, 0, 0.5, 0.02, 0.42, paint.deck);
  return mesh();
}

// 03 聚变与低光速推进：舱底聚变室、三台朝下喷管，以及备用反物质喷口
export function fusion() {
  const kit = workshop();
  const { barrel, hoop, strut, ball, mesh } = kit;
  barrel(-0.42, -0.28, 0.16, 0.18, paint.fusion, 20, 0, 0, 'y');
  hoop([0, -0.3, 0], [0, 1, 0], 0.19, 0.012, paint.heat, 28, 6);
  const bases = tetraVertices(1).slice(1);
  bases.forEach((p, k) => {
    const x = p[0] * 0.42, z = p[2] * 0.42, y0 = -0.4;
    strut([x, y0, z], [p[0] * 0.55, -0.38, p[2] * 0.55], 0.02, paint.gun, 6);
    barrel(y0 - NOZZLE.length, y0, NOZZLE.radius * 0.7, NOZZLE.radius, paint.nozzle, 16, x, z, 'y');
    hoop([x, y0 - NOZZLE.length, z], [0, -1, 0], NOZZLE.radius * 0.72, 0.01, paint.thruster, 18, 6);
    ball([x, y0 - NOZZLE.length - 0.01, z], 0.03, paint.thruster, [1, 0.6, 1], 10);
    if (k === 0) barrel(y0 - 0.08, y0 + 0.02, 0.028, 0.034, paint.core, 12, x * 0.15, z * 0.15 + 0.08, 'y');
  });
  return mesh();
}

// 04 曲率引擎：质心附近的场核与伸向四个顶点的发射杆
export function curvature() {
  const kit = workshop();
  const { ball, hoop, strut, barrel, mesh, outer } = kit;
  ball([0, CORE.y, 0], CORE.radius, paint.core, [1, 1, 1], 20);
  hoop([0, CORE.y, 0], [0, 1, 0], CORE.radius + 0.03, 0.012, paint.emitter, 32, 7);
  hoop([0, CORE.y, 0], [1, 0, 0], CORE.radius + 0.03, 0.01, paint.emitter, 28, 6);
  barrel(CORE.y - 0.08, CORE.y + 0.08, 0.05, 0.05, paint.emitter, 14, 0, 0, 'y');
  for (const v of outer) {
    const tip = asV(v).multiplyScalar(0.62);
    strut([0, CORE.y, 0], [tip.x, tip.y, tip.z], 0.012, paint.emitter, 7);
    ball([tip.x, tip.y, tip.z], 0.028, paint.emitter, [1, 1, 1], 10);
  }
  return mesh();
}

// 05 穿梭机对接口：一侧面的圆形对接环与锁扣
export function dock() {
  const kit = workshop();
  const { hoop, disc, barrel, box, mesh } = kit;
  const n = asV(faceNormal(OUTER, DOCK_FACE));
  const c = offsetOnFace(DOCK_FACE, 0.01);
  hoop(c, n, DOCK.outer, 0.018, paint.dock, 36, 8);
  hoop(c.clone().addScaledVector(n, 0.02), n, DOCK.inner, 0.012, paint.lock, 32, 7);
  disc(c.clone().addScaledVector(n, -0.01), n, DOCK.inner - 0.01, paint.dark, 24);
  const collar = c.clone().addScaledVector(n, DOCK.depth);
  hoop(collar, n, DOCK.outer + 0.01, 0.014, paint.lock, 32, 7);
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    const side = new Vector3(n.z, 0, -n.x).normalize();
    const up = new Vector3().crossVectors(n, side).normalize();
    const p = c.clone().addScaledVector(side, Math.cos(a) * (DOCK.outer + 0.03))
      .addScaledVector(up, Math.sin(a) * (DOCK.outer + 0.03));
    box(p.x, p.y, p.z, 0.04, 0.03, 0.04, paint.lock);
  }
  barrel(-0.02, 0.05, 0.04, 0.04, paint.gun, 10, c.x, c.z, 'y');
  return mesh();
}

// 06 监视与全景系统：顶点传感器、通信桅、对地遥感碟、舱内全景投映带、慢光速检测
export function sensors() {
  const kit = workshop();
  const { ball, strut, hoop, disc, box, mesh, outer } = kit;
  const apex = outer[0];
  strut(apex, [apex.x, apex.y + 0.16, apex.z], 0.01, paint.sensor, 7);
  ball([apex.x, apex.y + 0.18, apex.z], 0.028, paint.dish, [1, 1, 1], 12);
  hoop([apex.x, apex.y + 0.12, apex.z], [0, 1, 0], 0.05, 0.006, paint.emitter, 18, 5);
  for (let i = 1; i < 4; i++) {
    ball(outer[i], 0.032, paint.sensor, [1, 0.8, 1], 12);
    ball(asV(outer[i]).multiplyScalar(0.92), 0.018, paint.light(0.2 + i * 0.2), [1, 1, 1], 8);
  }
  const down = asV(faceNormal(OUTER, 3));
  const belly = offsetOnFace(3, 0.02);
  disc(belly, down, 0.16, paint.dish, 24);
  hoop(belly, down, 0.175, 0.012, paint.sensor, 24, 6);
  strut([belly.x, belly.y, belly.z], [belly.x + down.x * 0.08, belly.y + down.y * 0.08, belly.z + down.z * 0.08], 0.012, paint.sensor, 6);
  box(0.02, 0.34, -0.02, 0.28, 0.03, 0.04, paint.screen);
  box(-0.02, 0.18, 0.08, 0.04, 0.03, 0.22, paint.screen);
  ball([0.08, 0.4, 0.02], 0.025, paint.light(0.1), [1, 1, 1], 10);
  hoop([0, 0.08, 0], [0, 1, 0], 0.34, 0.008, paint.screen, 36, 5);
  return mesh();
}
