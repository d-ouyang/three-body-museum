import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { door, grip, hall, holo, lid, pedestal, wall } from '../src/components.mjs';
import { bounds } from '../src/model.mjs';
import { COVER, DOOR, HALL, OUTER, PEDESTAL, SEAT, SWITCH } from '../src/layout.mjs';

const box = build => {
  const g = build();
  g.computeBoundingBox();
  return g.boundingBox;
};

test('布局：所有部件都落在半圆大厅的平面范围内', () => {
  for (const b of bounds()) {
    assert.ok(b.min.x >= -OUTER - 0.06 && b.max.x <= OUTER + 0.06, '横向越出大厅');
    assert.ok(b.min.z >= -OUTER - 0.06 && b.max.z <= HALL.front + 0.08, '纵深越出大厅');
  }
});

test('布局：红色开关卧在开关座的托架上，位于大厅正中、指向弧形白墙', () => {
  const s = box(grip), p = box(pedestal);
  assert.ok(s.min.y >= PEDESTAL.top + 0.005, '开关应高于托架面');
  assert.ok(s.min.y <= PEDESTAL.top + 0.02, '开关应贴着托架');
  assert.ok(Math.abs(s.getCenter(new Vector3()).z - SEAT.z) < 0.02 && Math.abs(s.getCenter(new Vector3()).x) < 1e-6);
  assert.ok(s.max.z - s.min.z > 4 * (s.max.x - s.min.x), '开关应是沿 z 方向的条状物');
  assert.ok(p.min.y >= -1e-9 && p.max.y < 0.3);
});

test('布局：关闭的护盖完整罩住红色开关', () => {
  const s = box(grip);
  const { glass } = lid();
  glass.computeBoundingBox();
  const closed = glass.boundingBox.clone().translate(new Vector3(COVER.hingeX, COVER.hingeY, COVER.hingeZ));
  for (const axis of ['x', 'z']) {
    assert.ok(closed.min[axis] < s.min[axis] && closed.max[axis] > s.max[axis], `护盖在 ${axis} 方向没罩住开关`);
  }
  assert.ok(closed.max.y > s.max.y);
});

test('布局：钢门比两侧直墙更厚，并且正好填满门洞', () => {
  const d = box(door);
  assert.ok(DOOR.z1 - DOOR.z0 > HALL.front * 1.5, '钢门应明显厚于墙体');
  assert.ok(d.max.y >= DOOR.height);
  assert.ok(d.min.x <= -DOOR.half && d.max.x >= DOOR.half);
});

test('布局：弧形白墙内半径与大厅一致、高于开关座，全息数字悬浮在投影台上方', () => {
  const w = box(wall);
  assert.ok(Math.abs(w.min.z + OUTER) < 0.05 && w.max.z <= 1e-6, '弧形白墙应位于大厅后方的半圆上');
  assert.ok(w.max.y > PEDESTAL.top + 0.15);
  const h = box(holo);
  assert.ok(h.max.y > SWITCH.y, '全息数字悬浮在开关高度之上');
  assert.ok(h.max.x < -0.15, '全息按钮位于开关座左侧，50% 剖切后仍保留');
  const base = box(hall);
  assert.ok(base.min.y < -HALL.base + 0.02, '岩基位于地板下方');
});

test('几何：每个部件合并网格的三角形绕序与顶点法线一致（剖面填充依赖此约定）', () => {
  for (const build of [grip, pedestal, holo, wall, door, hall]) {
    const g = build();
    const pos = g.attributes.position, nor = g.attributes.normal, idx = g.index;
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), n = new Vector3();
    let agree = 0, total = 0;
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i));
      b.fromBufferAttribute(pos, idx.getX(i + 1));
      c.fromBufferAttribute(pos, idx.getX(i + 2));
      const face = b.clone().sub(a).cross(c.clone().sub(a));
      if (face.lengthSq() < 1e-14) continue;
      n.fromBufferAttribute(nor, idx.getX(i)).add(new Vector3().fromBufferAttribute(nor, idx.getX(i + 1))).add(new Vector3().fromBufferAttribute(nor, idx.getX(i + 2)));
      total++;
      if (face.dot(n) > 0) agree++;
    }
    assert.ok(agree / total > 0.995, `${build.name} 绕序与法线不一致：${agree}/${total}`);
  }
});
