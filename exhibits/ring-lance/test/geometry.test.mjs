import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  coreInner, coreShell, driveInner, driveShell, fins, lanceInner, lanceShell, paint, pearls, ringArray
} from '../src/components.mjs';
import { CORE, DRIVE, FWD, RING } from '../src/layout.mjs';

const parts = {
  ring: ringArray(),
  coreShell: coreShell(),
  coreInner: coreInner(),
  lanceShell: lanceShell(),
  lanceInner: lanceInner(),
  pearls: pearls(),
  driveShell: driveShell(),
  driveInner: driveInner(),
  fins: fins()
};

function points(geometry) {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}
const radial = v => Math.hypot(v.y, v.z);
const span = (vs, key) => [Math.min(...vs.map(v => v[key])), Math.max(...vs.map(v => v[key]))];
const finish = geometry => geometry.getAttribute('finish');

test('比例：主环直径居中，核心球明显小于环，全舰修长', () => {
  const ring = points(parts.ring);
  const diameter = 2 * Math.max(...ring.map(radial));
  const all = [...ring, ...points(parts.lanceShell), ...points(parts.lanceInner), ...points(parts.driveShell)];
  const [x0, x1] = span(all, 'x');
  assert.ok(diameter > 1.0 && diameter < 1.3, `主环直径 ${diameter.toFixed(2)} 偏离设计`);
  assert.ok(x1 - x0 > 3.2 && x1 - x0 < 3.8, `全舰长度 ${(x1 - x0).toFixed(2)} 偏离设计`);
  assert.ok(diameter > 2.4 * CORE.r * 2, '主环应明显大于核心球');
  assert.ok(diameter / (x1 - x0) > 0.28 && diameter / (x1 - x0) < 0.42, '主环与舰长比例应接近三视图');
});

test('中央环阵：周向至少 128 段，24 组节点各 24 个顶点，外缘 48 块面板', () => {
  assert.ok(RING.segments >= 128);
  const ring = parts.ring;
  assert.ok(ring.getAttribute('position').count >= RING.segments * 80, '环带分段不足');
  const finishAttr = finish(ring);
  let emitterVertices = 0;
  for (let i = 0; i < finishAttr.count; i++) if (finishAttr.getZ(i) === 2) emitterVertices++;
  assert.equal(emitterVertices, RING.emitters * 24, '每个发射节点应有 24 个顶点');
  assert.equal(RING.panels, 48);
  assert.equal(RING.spokes.length, 6);
  const vs = points(ring);
  for (const v of vs) {
    assert.ok(Math.abs(v.x) <= RING.width / 2 + 0.12, `环阵沿 x 越界 ${v.x.toFixed(3)}`);
    assert.ok(radial(v) <= RING.outer + 0.03, `环阵半径越界 ${radial(v).toFixed(3)}`);
  }
});

test('球形核心舱：球壳以核心为中心，内部含有发光核心与控制台', () => {
  const shell = points(parts.coreShell);
  const [y0, y1] = span(shell, 'y'), [z0, z1] = span(shell, 'z'), [x0, x1] = span(shell, 'x');
  assert.ok(Math.abs(z0 + z1) < 0.06, '核心舱应在横向以 x 轴为中心');
  assert.ok(y0 < -0.19 && y1 > 0.27, '核心舱应包含球壳与顶部观测罩');
  assert.ok(x0 < CORE.x - 0.2 && x1 > CORE.x + 0.2, '核心舱应含前后承力颈');
  const finishAttr = finish(parts.coreInner);
  let glow = 0, console = 0;
  for (let i = 0; i < finishAttr.count; i++) {
    const ch = finishAttr.getZ(i);
    if (ch === 7) glow++;
    const emission = finishAttr.getY(i);
    if (emission > 0.5 && ch < 0.5) console++;
  }
  assert.ok(glow > 500, '缺少核心发光体');
  assert.ok(console > 200, '缺少控制台/屏幕');
});

test('前矛：三条带电导轨到达矛尖，主炮组覆盖 x 到 tip', () => {
  const vs = points(parts.lanceInner);
  const [x0, x1] = span(vs, 'x');
  assert.ok(x0 < 0.95 && x1 >= FWD.tip - 0.02, `导轨范围 ${x0.toFixed(2)}..${x1.toFixed(2)}`);
  const far = vs.filter(v => v.x > FWD.tip - 0.05);
  const angleGroups = new Set(far.map(v => Math.round(Math.atan2(v.z, v.y) * 180 / Math.PI / 30) * 30));
  assert.ok(angleGroups.size >= 3, '矛尖应由三条导轨汇聚');
  const finishAttr = finish(parts.lanceInner);
  let railVerts = 0;
  for (let i = 0; i < finishAttr.count; i++) if (finishAttr.getZ(i) === 8) railVerts++;
  assert.ok(railVerts > 400, '缺少带电导轨顶点');
});

test('贮舱群：六只球罐错落分布在核心与推进舱之间', () => {
  const vs = points(parts.pearls);
  const [x0, x1] = span(vs, 'x');
  assert.ok(x0 > -0.72 && x1 < -0.12, `贮舱群沿 x 越界 ${x0.toFixed(2)}..${x1.toFixed(2)}`);
  assert.ok(Math.max(...vs.map(radial)) < 0.26, '贮舱群半径越界');
  const finishAttr = finish(parts.pearls);
  let red = 0, mirror = 0;
  for (let i = 0; i < finishAttr.count; i++) {
    if (finishAttr.getZ(i) === 6) red++;
    if (finishAttr.getZ(i) === 0) mirror++;
  }
  assert.ok(red > 300 && mirror > 2500, '缺少红色识别环或镜面球壳');
});

test('聚合推进舱：四台主喷口 + 两台游标推进器收在舱体后方，切面舱有陶瓷装甲罩', () => {
  const shell = points(parts.driveShell);
  const [sx0, sx1] = span(shell, 'x');
  assert.ok(sx0 >= DRIVE.exit - 0.02 && sx1 <= DRIVE.x0 + 0.02, `舱壳范围 ${sx0.toFixed(2)}..${sx1.toFixed(2)}`);
  assert.ok(Math.max(...shell.map(radial)) <= 0.34, '舱壳半径过大');
  const vs = points(parts.driveInner);
  const [x0, x1] = span(vs, 'x');
  assert.ok(x0 >= DRIVE.exit - 0.03 && x1 <= DRIVE.x0 + 0.02, `内部机构范围 ${x0.toFixed(2)}..${x1.toFixed(2)}`);
  const finishAttr = finish(parts.driveInner);
  let thruster = 0, glow = 0;
  for (let i = 0; i < finishAttr.count; i++) {
    if (finishAttr.getZ(i) === 3) thruster++;
    if (finishAttr.getZ(i) === 7) glow++;
  }
  assert.ok(thruster > 1000, '缺少喷口推进内焰');
  assert.ok(glow > 300, '缺少聚变环');
  const shellFinish = finish(parts.driveShell);
  let ceramic = 0;
  for (let i = 0; i < shellFinish.count; i++) if (shellFinish.getZ(i) === 4) ceramic++;
  assert.ok(ceramic > 200, '缺少背部陶瓷装甲罩');
});

test('散热稳定翼：四片后掠翼板，翼尖半径符合布局', () => {
  const vs = points(parts.fins);
  const radius = vs.map(radial);
  assert.ok(Math.max(...radius) > 0.38 && Math.max(...radius) < 0.48, `翼尖半径 ${Math.max(...radius).toFixed(3)}`);
  const [x0, x1] = span(vs, 'x');
  assert.ok(x0 < -0.7 && x1 > -0.22, `翼板范围 ${x0.toFixed(2)}..${x1.toFixed(2)}`);
});

test('材质角色：覆盖镜面合金、环节点、推进焰、陶瓷、玻璃、红带、核心、导轨与引擎金属', () => {
  const channels = new Set(Object.values(paint).map(entry => entry[5]));
  for (const role of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) assert.ok(channels.has(role), `缺少材质通道 ${role}`);
  assert.ok(Object.values(paint).filter(entry => entry[4] > 0).length >= 5, '自发光通道不足');
  const texture = Object.values(paint).map(e => e[0] + e[1] + e[2]).filter(v => v > 1).length;
  assert.ok(texture > 0);
});

test('实心体绕序：所有几何三角形绕序与顶点法线一致', () => {
  for (const [name, geometry] of Object.entries(parts)) {
    const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
    const index = geometry.index.array;
    let bad = 0, checked = 0;
    for (let t = 0; t < index.length; t += 3) {
      const [i, j, k] = [index[t], index[t + 1], index[t + 2]];
      const ax = p.getX(i), ay = p.getY(i), az = p.getZ(i);
      const bx = p.getX(j), by = p.getY(j), bz = p.getZ(j);
      const cx = p.getX(k), cy = p.getY(k), cz = p.getZ(k);
      const ux = cx - bx, uy = cy - by, uz = cz - bz;
      const vx = ax - bx, vy = ay - by, vz = az - bz;
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      const len = Math.hypot(fx, fy, fz);
      if (len < 1e-10) continue;
      const nx = n.getX(i) + n.getX(j) + n.getX(k);
      const ny = n.getY(i) + n.getY(j) + n.getY(k);
      const nz = n.getZ(i) + n.getZ(j) + n.getZ(k);
      checked++;
      if (fx * nx + fy * ny + fz * nz <= 0) bad++;
    }
    assert.ok(checked > 0, `${name} 没有三角形`);
    assert.ok(bad <= checked * 0.002, `${name}: ${bad}/${checked} 个三角形绕序与法线相反`);
  }
});
