import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { STEADY_PHASE, burnFor, catalog, createProbe, cutFor, daylight } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '旋转圆筒舱壁', '内壁城市', '人造太阳', '北端圆盘与轴心电梯', '太空港', '城市推进器'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：原著尺寸只用原著数字，不编造额外尺寸', () => {
  const all = catalog.map(p => p.detail + p.note).join('');
  for (const canon of ['四十五千米', '八千米', '三百五十九平方千米', '十千米']) assert.ok(all.includes(canon), canon);
  assert.ok(!/\d\s*(米|千米|公里|m\b|km\b)/.test(all), '不应出现阿拉伯数字尺寸');
});

test('往复：拆解、剖切、旋转、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，内壁城市保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0);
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
  const found = sweep(probe, new Vector3(0.35, -0.3, -1).normalize(), [-3.4, 3.6, -1.3, 1.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正面射线未剖切时命中舱壁，剖切 50% 时穿过切口落到后半圈城市或中轴太阳', () => {
  const probe = createProbe();
  const city = new Raycaster(new Vector3(0.5, -0.2, 4), new Vector3(0, 0, -1));
  const sun = new Raycaster(new Vector3(0, 0.01, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(city), 0);
  assert.equal(probe.pick(sun), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(city), 1);
  assert.equal(probe.pick(sun), 2);
  probe.pose({ slice: 0.8 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(sun), 1, '剖面越过中轴后太阳隐去，射线落到城市');
});

test('拾取：剖切后第一个有效命中位于剖面之后', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-0.7, 0.25, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const index = probe.pick(ray);
  assert.ok(index === 0 || index === 1);
  const hit = ray.intersectObjects(probe.parts, true).find(h => h.point.z <= 1e-5);
  assert.ok(hit && hit.object.userData.index === index);
});

test('旋转：人造太阳开启后圆筒绕长轴转动，剖面与拾取仍以静止坐标为准', () => {
  const probe = createProbe();
  for (let t = 0.05; t < 6; t += 0.05) probe.pose({ effect: 1, time: t, slice: 0.5 });
  assert.ok(probe.light.angle > 0.5, '圆筒应已转过一个可见角度');
  assert.equal(probe.parts[1].children[0].rotation.x, probe.light.angle);
  assert.equal(probe.parts[2].children[0].rotation.x, 0, '悬浮的太阳不随圆筒转动');
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(0.5, -0.2, 4), new Vector3(0, 0, -1));
  assert.equal(probe.pick(ray), 1);
  probe.pose({});
  assert.equal(probe.light.angle, 0);
});

test('昼夜：白天太阳最亮、无灯；夜里太阳暗到月光、灯海全亮；减少动态效果固定在黄昏前', () => {
  const noon = daylight(0.3), night = daylight(0.8), steady = daylight(STEADY_PHASE);
  assert.equal(noon.tone, 1);
  assert.equal(noon.lights, 0);
  assert.ok(night.tone < 0.3 && night.lights === 1);
  assert.ok(night.color[2] > night.color[0], '夜里太阳变成银色');
  assert.ok(steady.tone > 0.6 && steady.lights > 0 && steady.color[2] < steady.color[0]);
  assert.ok(burnFor(6.25) > 0.9 && burnFor(2) === 0);
});

test('减少动态效果：开启人造太阳时不旋转、不点火、画面不随时间变化', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, time: 3, steady: true });
  const a = { ...probe.light, color: probe.light.color.toArray() };
  probe.pose({ effect: 1, time: 9.7, steady: true });
  assert.deepEqual({ ...probe.light, color: probe.light.color.toArray() }, a);
  assert.equal(a.angle, 0);
  assert.equal(a.burn, 0);
});

test('单件隔离：其余部件缩小并最终隐藏；查看内壁城市时自动剖开前半圈', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].scale.x, 1);
  probe.pose({ isolated: 1, isolation: 1 });
  assert.equal(probe.parts[1].userData.cut, 0);
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(0.5, -0.2, 4), new Vector3(0, 0, -1));
  assert.equal(probe.pick(ray), 1);
  probe.pose({});
  assert.equal(probe.parts[1].userData.cut, 9);
});
