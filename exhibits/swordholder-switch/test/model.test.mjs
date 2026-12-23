import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { COVER, SEAT, SWITCH } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '红色开关', '开关座与护盖', '全息按钮 1–5', '弧形白墙', '黑色钢门', '半圆大厅与岩基'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些部分为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
  assert.equal(catalog[1].tag, '同人推演', '开关座与护盖原著没有，必须标为同人推演');
});

test('部件目录：红色开关写明原著的四个按钮与防误触；不编造原著没有的尺寸', () => {
  assert.match(catalog[0].detail, /四个按钮/);
  assert.match(catalog[0].detail, /顶端/);
  assert.match(catalog[0].detail, /顺序/);
  assert.match(catalog[4].detail, /一米多厚/);
  for (const part of catalog) {
    const words = part.detail + part.note;
    assert.ok(!/\d+(\.\d+)?\s*(米|厘米|m\b|cm\b)/.test(words), `${part.title} 出现了原著没有的尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移，护盖也回到关闭位置（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
  const probe = createProbe();
  probe.pose({ effect: 1, steady: true });
  assert.ok(Math.abs(probe.lid.rotation.z - COVER.open) < 1e-9);
  probe.pose({});
  assert.equal(probe.lid.rotation.z, 0);
});

test('拆解：部件组位移等于 travel × spread', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[0].position.y - catalog[0].travel[1] / 2) < 1e-9);
});

test('护盖：开启后随时间缓缓掀起，减少动态效果时直接到位，关闭开关即合上', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, time: 10 });
  assert.equal(probe.lid.rotation.z, 0, '开启瞬间护盖仍关闭');
  probe.pose({ effect: 1, time: 11.3 });
  const half = probe.lid.rotation.z;
  assert.ok(half > 0 && half < COVER.open, '1.3 秒时护盖应处于半开');
  probe.pose({ effect: 1, time: 20 });
  assert.ok(Math.abs(probe.lid.rotation.z - COVER.open) < 1e-9);
  probe.pose({ effect: 0, time: 21 });
  assert.equal(probe.lid.rotation.z, 0);
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.025) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.3, -0.8, -0.6).normalize(), [-1.6, 1.6, -0.6, 1.4]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：同一条横向射线未剖切时命中弧形白墙，剖切 50% 时穿过切口落到红色开关的空心握把内', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(5, SWITCH.y + 0.004, SEAT.z), new Vector3(-1, 0, 0));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 3);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 0);
});

test('拾取：剖切后结果与画面一致——命中点都在剖面之后，且是第一个未被剖掉的表面', () => {
  const probe = createProbe();
  for (const slice of [0.3, 0.5, 0.8]) {
    probe.pose({ slice });
    probe.root.updateMatrixWorld(true);
    const cut = cutFor(slice);
    const ray = new Raycaster(), direction = new Vector3(-0.7, -0.5, -0.5).normalize();
    for (let x = -1.2; x <= 1.2; x += 0.08) {
      for (let y = -0.4; y <= 0.6; y += 0.08) {
        ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
        const first = ray.intersectObjects(probe.parts, true).find(hit => hit.object.userData.index !== undefined &&
          probe.parts[hit.object.userData.index].worldToLocal(hit.point.clone()).x <= cut + 1e-5);
        assert.equal(probe.pick(ray), first ? first.object.userData.index : -1);
        if (first) assert.ok(first.point.x <= cut + 1e-5);
      }
    }
  }
});

test('拾取：护盖关闭时从上方点中护盖，开启后同一点落到红色开关', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0, 2, SEAT.z + 0.05), new Vector3(0, -1, 0));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 1);
  probe.pose({ effect: 1, steady: true });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 1, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 1));
  assert.equal(probe.parts[1].scale.x, 1);
  assert.equal(probe.parts[1].position.length(), 0);
  probe.pose({ isolated: 1, isolation: 0.5 });
  assert.ok(probe.parts[5].visible && probe.parts[5].scale.x < 0.51);
});
