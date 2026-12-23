import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { CAR_INDEX, catalog, climb, createProbe, cutFor } from '../src/model.mjs';
import { CAR, CLIMB, RAIL, TERMINAL } from '../src/layout.mjs';

test('部件目录：5 组部件，编号 01–05 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 5);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05']);
  assert.deepEqual(catalog.map(p => p.title), [
    '海上基点 · 凡尔纳岛', '导轨（截取段）', '运载舱', '同步轨道终端站', '配重站 · 黄河站'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('往复：拆解、剖切、隔离、上升 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，导轨保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0);
});

function sweep(probe, direction, range, step = 0.02) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const [x0, x1, y0, y1] = range;
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 5 组部件都能被射线选中（正面与斜俯视）', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  for (const direction of [new Vector3(0, 0, -1), new Vector3(0.45, -0.3, -1).normalize()]) {
    const found = sweep(probe, direction, [-1.2, 1.4, -2.4, 2.4]);
    for (let i = 0; i < catalog.length; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
  }
});

test('拾取：剖切 50% 时，穿过运载舱前半的射线落到舱内，而不是被剖掉的舱壳', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(CAR.x + 0.05, CAR.rest + 0.04, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), CAR_INDEX);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  const first = ray.intersectObjects(probe.parts, true)[0];
  assert.ok(first.point.z > 0, '未剖切时最先命中的是前半舱壳');
  assert.equal(probe.pick(ray), CAR_INDEX, '剖切后仍应命中后半舱内');
});

test('拾取：剖切 50% 时，终端站前半圈被剖掉，射线穿过它落到导轨上', () => {
  const probe = createProbe();
  const front = new Raycaster(new Vector3(0, TERMINAL.y, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(front), 3, '未剖切时正面先命中终端站外环');
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(front), 1, '剖切后前半圈与大厅前壁不再拦截，射线落到导轨');
  probe.pose({ slice: 1 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(front), -1, '全部剖掉后不应再拾取到任何部件');
});

test('旋转：终端站随时间转动，剖切与拾取仍在部件组坐标系中一致', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5, time: 9 });
  const body = probe.parts[3].userData.body;
  assert.ok(Math.abs(body.rotation.y) > 0.1, '终端站应缓缓旋转');
  assert.equal(body.material.uniforms.spin.value, body.rotation.y);
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(0.5, TERMINAL.y, 4), new Vector3(0, 0, -1));
  const hit = ray.intersectObjects(probe.parts, true).find(h => probe.parts[3].worldToLocal(h.point.clone()).z <= 1e-5);
  assert.ok(hit);
  probe.pose({ slice: 0.5, time: 9, steady: true });
  assert.equal(body.rotation.y, 0, '减少动态效果时静止');
});

test('上升：运载舱沿导轨往返，信号灯只亮到运载舱所在高度，红灯永不亮', () => {
  const probe = createProbe();
  const car = probe.parts[CAR_INDEX];
  const look = car.userData.looks[0];
  probe.pose({ effect: 0, time: 5 });
  assert.equal(car.position.y, 0);
  assert.equal(look.uniforms.lamp.value, 0);
  const heights = [];
  for (let t = 0; t < CLIMB.cycle; t += 0.25) {
    probe.pose({ effect: 1, time: t });
    const y = CAR.rest + car.position.y;
    heights.push(y);
    assert.ok(y >= CLIMB.bottom - 1e-9 && y <= CLIMB.top + 1e-9);
    assert.ok(Math.abs(look.uniforms.litY.value - (y + 0.02)) < 1e-9);
    assert.equal(look.uniforms.signal.value.z, 0);
  }
  assert.ok(Math.min(...heights) <= CLIMB.bottom + 1e-9 && Math.max(...heights) >= CLIMB.top - 1e-9);
  assert.ok(CLIMB.bottom > RAIL.low && CLIMB.top < TERMINAL.hubLow);
  const mid = climb(6);
  assert.equal(mid.green, 1);
  assert.equal(climb(11).yellow, 1);
});

test('上升：减少动态效果时运载舱停在固定高度，画面不随时间变化', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, time: 1, steady: true });
  const a = probe.parts.map(p => p.position.toArray().concat(p.userData.body.rotation.y));
  probe.pose({ effect: 1, time: 7.7, steady: true });
  const b = probe.parts.map(p => p.position.toArray().concat(p.userData.body.rotation.y));
  assert.deepEqual(a, b);
});

test('单件隔离：其余部件缩小并最终隐藏；单看运载舱时它回到停靠位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].position.length(), 0);
  probe.pose({ isolated: CAR_INDEX, isolation: 1, effect: 1, time: 6 });
  assert.equal(probe.parts[CAR_INDEX].position.length(), 0);
});
