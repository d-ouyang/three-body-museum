import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor, swing } from '../src/model.mjs';
import { AMPLITUDE, BOB, CABLE, PIVOT } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '全金属双塔', '天桥与摆轴', '镜面摆锤与悬缆', '高架绞车', '纪念碑基座与动力开关', '朝歌石摆对照模型'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些细节为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：不把具体尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|公里|千米|吨|m\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、摆动、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，双塔保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[0].position.length(), 0);
});

test('摆动：关闭时静止；开启后在 ±摆幅内往复，周期随时间起伏；减少动态效果时停在释放位置', () => {
  assert.deepEqual(swing(0, 3), { angle: 0, velocity: 0 });
  const samples = Array.from({ length: 400 }, (_, k) => swing(1, k * 0.1).angle);
  assert.ok(Math.max(...samples) > AMPLITUDE * 0.98 && Math.min(...samples) < -AMPLITUDE * 0.98);
  assert.ok(samples.every(a => Math.abs(a) <= AMPLITUDE + 1e-9));
  assert.equal(swing(1, 0).angle, AMPLITUDE, '从绞车一侧的最高处释放');
  assert.deepEqual(swing(1, 2.7, true), swing(1, 9.1, true));
  assert.equal(swing(0.5, 4, true).angle, AMPLITUDE / 2);
  // 相邻两次过零的间隔不是常数（巨月引力调制周期）
  const crossings = [];
  for (let k = 1; k < 4000; k++) {
    if (Math.sign(swing(1, k * 0.02).angle) !== Math.sign(swing(1, (k - 1) * 0.02).angle)) crossings.push(k * 0.02);
  }
  const gaps = crossings.slice(1).map((t, i) => t - crossings[i]);
  assert.ok(Math.max(...gaps) - Math.min(...gaps) > 0.3, '摆动周期应随巨月起伏');
});

test('摆动：摆锤绕摆轴转动，摆锤中心始终在以缆长为半径的圆弧上', () => {
  const probe = createProbe();
  for (const time of [0, 1.3, 2.9, 4.4]) {
    probe.pose({ effect: 1, time });
    probe.root.updateMatrixWorld(true);
    const holder = probe.parts[2].userData.swing;
    const center = holder.localToWorld(new Vector3(0, BOB.y - PIVOT.y, 0));
    assert.ok(Math.abs(center.distanceTo(new Vector3(0, PIVOT.y, 0)) - CABLE) < 1e-6);
    assert.ok(Math.abs(center.x) < 1e-9, '摆动不离开摆动平面');
  }
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.025) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(-0.5, -0.15, -1).normalize(), [-3.5, 3, -1, 3.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：拆解且摆动时 6 组部件仍都能被选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1, effect: 1, time: 1.1 });
  const found = sweep(probe, new Vector3(-0.5, -0.15, -1).normalize(), [-3.5, 3, -1, 3.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 摆动时无法被拾取`);
});

test('拾取：沿天桥方向射向摆锤，剖切 50% 后命中点从镜面外壳移到切口后的内壁', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(6, BOB.y + 0.05, 0.12), new Vector3(-1, 0, 0));
  const accepted = () => ray.intersectObjects(probe.parts, true)
    .find(h => probe.section.value > 8 || h.object.worldToLocal(h.point.clone()).x <= probe.section.value + 1e-5);
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 2);
  assert.ok(accepted().point.x > 0.1, '未剖切时命中外壳正面');
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 2);
  assert.ok(accepted().point.x <= 1e-5, '剖切后命中剖面之后的部分');
  probe.pose({ slice: 0.75 });
  probe.root.updateMatrixWorld(true);
  assert.notEqual(probe.pick(ray), 2, '剖面越过摆锤后不再选中摆锤');
});

test('拾取：剖切后被剖掉的前半部分不拦截，射线落在剖面之后', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(6, 0.2, 0.4), new Vector3(-1, 0, 0));
  const first = ray.intersectObjects(probe.parts, true)[0];
  assert.ok(first.point.x > 0, '未经剖切过滤时，第一个命中在剖面之前');
  assert.equal(probe.pick(ray), 4, '剖切后应选中剖面之后的基座');
  const hit = ray.intersectObjects(probe.parts, true).find(h => h.object.worldToLocal(h.point.clone()).x <= 1e-5);
  assert.ok(hit.point.x <= 1e-5);
});

test('单件隔离：其余部件缩小并最终隐藏，摆锤在隔离时停摆', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1, effect: 1, time: 2 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.ok(probe.parts[2].userData.swing.rotation.x === 0);
  probe.pose({ isolated: 2, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
