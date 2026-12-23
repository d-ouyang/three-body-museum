import { CylinderGeometry, BoxGeometry } from 'three';
import { workshop, paint, v } from './kit.mjs';
import {
  BILLBOARD, BIKES, BRANCHES, CARS, DOME, LEAVES, PLAZA, TRUNK,
  branchPoint, leafCenter, trunkRadius
} from './layout.mjs';

function tubeShell(kit, y0, y1, rOut0, rOut1, wall, mat, seg = 28) {
  const mid = (y0 + y1) / 2;
  kit.add(new CylinderGeometry(rOut1, rOut0, y1 - y0, seg, 1, true).translate(0, mid, 0), mat);
  kit.add(new CylinderGeometry(rOut1 - wall, rOut0 - wall, y1 - y0, seg, 1, true).translate(0, mid, 0), mat);
  kit.add(new CylinderGeometry(rOut0, rOut0 - wall, 0.012, seg).translate(0, y0, 0), paint.steel);
  kit.add(new CylinderGeometry(rOut1, rOut1 - wall, 0.012, seg).translate(0, y1, 0), paint.steel);
}

// 01 树干：支撑穹顶并悬挂建筑的空心基柱，内有电梯井、轿厢与底部大厅
export function trunk() {
  const kit = workshop();
  const { post, box, hoop, mesh } = kit;
  tubeShell(kit, TRUNK.base, TRUNK.top, TRUNK.r0, TRUNK.r1, TRUNK.wall, paint.shell, 36);
  post(0, 0, TRUNK.base + 0.02, TRUNK.top - 0.02, 0.055, 0.048, paint.gun, 20);
  box(0.0, 0.35, 0.0, 0.07, 0.12, 0.07, paint.steel);
  box(0.0, 0.35, 0.0, 0.05, 0.04, 0.05, paint.lamp);
  for (const y of [-0.7, -0.2, 0.3, 0.8, 1.3]) {
    const r = trunkRadius(y);
    hoop(v(0, y, 0), v(0, 1, 0), r + 0.006, 0.01, paint.steel, 36, 6);
    box(r - 0.01, y, 0, 0.02, 0.09, 0.06, paint.dark);
  }
  post(0, 0, TRUNK.base - 0.02, TRUNK.base + 0.22, TRUNK.hall, TRUNK.hall * 0.92, paint.concrete, 32);
  box(TRUNK.hall - 0.02, TRUNK.base + 0.1, 0, 0.04, 0.14, 0.16, paint.dark);
  hoop(v(0, TRUNK.top, 0), v(0, 1, 0), TRUNK.r1 + 0.03, 0.018, paint.trim, 36, 8);
  return { body: mesh() };
}

// 02 树枝：与树干垂直、长短不一的悬臂平台，一端悬空，形成桥梁
export function branches() {
  const kit = workshop();
  const { beam } = kit;
  for (const branch of BRANCHES) {
    const inner = trunkRadius(branch.y) + 0.01;
    const a = v(Math.cos(branch.angle) * inner, branch.y, Math.sin(branch.angle) * inner);
    const b = v(Math.cos(branch.angle) * (inner + branch.length), branch.y, Math.sin(branch.angle) * (inner + branch.length));
    beam(a, b, branch.width, 0.028, paint.concrete);
    const side = v(-Math.sin(branch.angle), 0, Math.cos(branch.angle)).multiplyScalar(branch.width * 0.42);
    const railA = a.clone().add(side).setY(branch.y + 0.05);
    const railB = b.clone().add(side).setY(branch.y + 0.05);
    kit.strut(railA, railB, 0.006, paint.steel, 6);
    kit.strut(railA.clone().sub(side.clone().multiplyScalar(2)), railB.clone().sub(side.clone().multiplyScalar(2)), 0.006, paint.steel, 6);
    const steps = 5;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const p = a.clone().lerp(b, t);
      kit.strut(p.clone().add(side).setY(branch.y + 0.014), p.clone().add(side).setY(branch.y + 0.05), 0.005, paint.steel, 5);
    }
    kit.box(b.x, branch.y - 0.01, b.z, 0.04, 0.02, 0.04, paint.trim);
  }
  return { body: kit.mesh() };
}

function hangLeaf(kit, glassKit, leaf) {
  const [hx, hy, hz] = branchPoint(leaf.branch, leaf.along);
  const [cx, cy, cz] = leafCenter(leaf);
  const [sx, sy, sz] = leaf.size;
  kit.strut(v(hx, hy - 0.014, hz), v(cx, cy + sy / 2, cz), 0.01, paint.steel, 8);
  if (leaf.glass) {
    glassKit.add(new BoxGeometry(sx, sy, sz).translate(cx, cy, cz), paint.glassWhite);
    kit.box(cx, cy, cz, sx + 0.012, 0.012, sz + 0.012, paint.steel);
    kit.box(cx, cy + sy / 2, cz, sx + 0.01, 0.01, sz + 0.01, paint.trim);
    kit.box(cx, cy - sy / 2, cz, sx + 0.01, 0.01, sz + 0.01, paint.trim);
  } else {
    kit.box(cx, cy, cz, sx, sy, sz, paint.leaf);
    kit.box(cx, cy + sy * 0.22, cz + sz / 2 + 0.005, sx * 0.78, sy * 0.2, 0.012, paint.lamp);
    kit.box(cx, cy - sy * 0.08, cz + sz / 2 + 0.005, sx * 0.78, sy * 0.18, 0.012, paint.lamp);
    kit.box(cx, cy - sy * 0.32, cz + sz / 2 + 0.005, sx * 0.78, sy * 0.14, 0.012, paint.lamp);
    kit.box(cx, cy, cz - sz / 2 - 0.004, sx * 0.74, sy * 0.58, 0.01, paint.trim);
    kit.box(cx, cy + sy / 2 + 0.01, cz, sx * 0.92, 0.016, sz * 0.92, paint.trim);
  }
}

// 03 悬挂建筑：像叶子一样挂在枝上的居住单元，疏密随枝而变
export function leaves() {
  const kit = workshop();
  const glass = workshop();
  for (const leaf of LEAVES) hangLeaf(kit, glass, leaf);
  return { body: kit.mesh(), glass: glass.mesh() };
}

function discCar(kit, x, y, z, yaw) {
  kit.disc(x, y, z, 0.095, 0.024, paint.car, 22);
  kit.disc(x, y + 0.02, z, 0.05, 0.02, paint.steel, 16);
  kit.box(x + Math.cos(yaw) * 0.07, y, z + Math.sin(yaw) * 0.07, 0.026, 0.012, 0.026, paint.lamp);
}

function bike(kit, x, y, z) {
  kit.box(x, y, z, 0.04, 0.06, 0.04, paint.gun);
  kit.hoop(v(x, y + 0.06, z), v(0, 1, 0), 0.075, 0.008, paint.steel, 22, 6);
  kit.hoop(v(x, y + 0.082, z), v(0, 1, 0), 0.064, 0.007, paint.trim, 22, 6);
}

// 04 空中交通：圆盘状飞车与同轴螺旋桨的伞式自行车
export function traffic() {
  const kit = workshop();
  for (const car of CARS) discCar(kit, car.x, car.y, car.z, car.yaw);
  for (const item of BIKES) bike(kit, item.x, item.y, item.z);
  return { body: kit.mesh() };
}

// 05 信息墙：广场边能认出过路人的广告牌
export function billboard() {
  const kit = workshop();
  const { x, z, y, w, h } = BILLBOARD;
  kit.post(x, z, PLAZA.top, y - h / 2, 0.03, 0.026, paint.steel, 12);
  kit.box(x, y, z, w, h, 0.03, paint.gun);
  kit.box(x, y, z + 0.018, w - 0.04, h - 0.04, 0.008, paint.screen);
  kit.box(x, y + h / 2 - 0.02, z + 0.02, 0.04, 0.012, 0.01, paint.lamp);
  return { body: kit.mesh() };
}

function realTree(kit, x, z, h) {
  kit.post(x, z, PLAZA.top, PLAZA.top + h * 0.45, 0.018, 0.014, paint.bark, 8);
  kit.ball(v(x, PLAZA.top + h * 0.62, z), h * 0.28, paint.crown, [1, 0.85, 1], 12);
}

// 06 穹顶与广场：支撑关系的截取穹顶、投影天幕、草地与真正的树林
export function ground() {
  const kit = workshop();
  kit.disc(0, (PLAZA.top + PLAZA.bottom) / 2, 0, PLAZA.radius, PLAZA.top - PLAZA.bottom, paint.plaza, 48);
  kit.disc(0, PLAZA.top + 0.004, 0, PLAZA.radius - 0.06, 0.01, paint.grass, 48);
  realTree(kit, -0.85, 0.7, 0.28);
  realTree(kit, 0.7, 0.95, 0.24);
  realTree(kit, -1.05, -0.55, 0.26);
  realTree(kit, 1.15, 0.15, 0.22);
  for (const [x, z] of [[-1.28, -0.2], [1.22, -0.85], [-0.35, -1.28]]) {
    kit.post(x, z, PLAZA.top, PLAZA.top + 0.55, 0.07, 0.055, paint.shell, 14);
  }
  kit.disc(0, DOME.y, 0, DOME.radius, DOME.thickness, paint.dome, 56);
  kit.disc(0, DOME.y - DOME.thickness / 2 - 0.006, 0, DOME.radius - 0.04, 0.012, paint.screen, 56);
  kit.hoop(v(0, DOME.y, 0), v(0, 1, 0), DOME.radius, 0.02, paint.trim, 56, 8);
  kit.disc(0, DOME.y + 0.02, 0, 0.26, 0.05, paint.lamp, 22);
  return { body: kit.mesh() };
}

export function flyingFleet() {
  const kit = workshop();
  for (let i = 0; i < 6; i++) discCar(kit, 0, 0, 0, 0);
  return kit.mesh();
}
