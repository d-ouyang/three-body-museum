import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { PLANET, SUN, SUNS, envelopeLevel, sunCenters } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '三颗太阳', '三体行星', '轨道导轨', '中轴与伸缩托臂', '底座与刻度环', '远征舰队航向针'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：不把尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|公里|千米|m\b|km\b|天文单位)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离、开关 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('恒纪元：一颗太阳在近处，另两颗更远且只剩内核（飞星）', () => {
  const rest = sunCenters(0);
  const near = rest.map(c => c.length());
  assert.ok(near[0] < near[1] && near[0] < near[2], '近处的太阳应是 01 号的第一颗');
  assert.equal(envelopeLevel(0, 0), 1);
  assert.ok(envelopeLevel(1, 0) < 0.2 && envelopeLevel(2, 0) < 0.2, '远处太阳的气层应几乎不可见');
});

test('三日凌空：三颗太阳都逼近行星、气层显形，且彼此与行星互不重叠', () => {
  for (const time of [0, 1.7, 5.3, 11]) {
    const aloft = sunCenters(1, time, false);
    const rest = sunCenters(0);
    aloft.forEach((c, i) => {
      assert.ok(c.length() < 0.95, `第 ${i + 1} 颗太阳应逼近行星`);
      assert.ok(c.length() > SUN.envelope + PLANET.atmosphere * 1.25, `第 ${i + 1} 颗太阳不应吞没行星`);
      if (SUNS[i].far) assert.ok(c.length() < rest[i].length());
      assert.equal(envelopeLevel(i, 1), 1);
    });
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 3; j++) assert.ok(aloft[i].distanceTo(aloft[j]) > SUN.envelope * 2, '太阳气层彼此重叠');
    }
  }
});

test('减少动态效果：三日凌空的太阳位置不随时间变化', () => {
  const a = sunCenters(1, 2, true), b = sunCenters(1, 9, true);
  a.forEach((c, i) => assert.ok(c.distanceTo(b[i]) < 1e-12));
  const probe = createProbe();
  probe.pose({ effect: 1, time: 2, steady: true });
  const first = probe.suns.map(s => s.core.position.clone());
  probe.pose({ effect: 1, time: 9, steady: true });
  probe.suns.forEach((s, i) => assert.ok(s.core.position.distanceTo(first[i]) < 1e-12));
});

test('托臂：始终从轴套伸到太阳内核', () => {
  const probe = createProbe();
  for (const state of [{}, { effect: 0.5, time: 3 }, { effect: 1, time: 7 }]) {
    probe.pose(state);
    probe.root.updateMatrixWorld(true);
    probe.arms.forEach((arm, i) => {
      const end = new Vector3(0, 1, 0).applyMatrix4(arm.matrix);
      assert.ok(end.distanceTo(probe.suns[i].core.position) < SUN.core, `托臂 ${i} 未到达太阳`);
    });
  }
});

test('拆解：部件组位移等于 travel × spread', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.02) {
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

test('拾取：拆解 100% 时 6 组部件都能被射线选中（恒纪元与三日凌空）', () => {
  for (const effect of [0, 1]) {
    const probe = createProbe();
    probe.pose({ spread: 1, effect });
    const found = sweep(probe, new Vector3(0.25, -0.35, -1).normalize(), [-2, 2, -2, 2]);
    for (let i = 0; i < 6; i++) assert.ok(found.has(i), `effect=${effect} 时 ${catalog[i].digit} 无法被拾取`);
  }
});

test('拾取：正对行星的射线未剖切时命中行星，剖面越过行星后改为命中其后的部件', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0.01, 0.03, 6), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 1);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 1, '剖到球心时射线落在行星后半球内壁（剖面）上');
  probe.pose({ slice: 0.6 });
  probe.root.updateMatrixWorld(true);
  assert.notEqual(probe.pick(ray), 1, '剖面越过行星后不应再选中行星');
});

test('拾取：剖切后，被剖掉的部分不拦截射线，结果与画面一致', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const direction = new Vector3(0.2, -0.3, -1).normalize();
  let checked = 0;
  for (let x = -1.2; x <= 1.2; x += 0.04) {
    for (let y = -1.2; y <= 1; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      const index = probe.pick(ray);
      if (index < 0) continue;
      const hit = ray.intersectObjects(probe.parts, true).find(h => {
        if (h.object.userData.index === undefined) return false;
        if (h.object.userData.ghost && h.object.material.uniforms.level.value < 0.35) return false;
        return probe.parts[h.object.userData.index].worldToLocal(h.point.clone()).z <= 1e-5;
      });
      assert.equal(hit.object.userData.index, index);
      assert.ok(hit.point.z <= 1e-5);
      checked++;
    }
  }
  assert.ok(checked > 100);
});

test('拾取：远处飞星的气层几乎不可见，不拦截射线；三日凌空时气层可被选中', () => {
  const probe = createProbe();
  const far = SUNS[1].rest;
  const edge = far.clone().add(new Vector3(SUN.core + 0.06, 0, 0));
  const ray = new Raycaster(edge.clone().setZ(6), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.notEqual(probe.pick(ray), 0);
  const aloft = sunCenters(1, 0, true)[1];
  ray.set(aloft.clone().add(new Vector3(SUN.core + 0.06, 0, 0)).setZ(6), new Vector3(0, 0, -1));
  probe.pose({ effect: 1, steady: true });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
});

test('剖面：剖切平面穿过行星与太阳时显示截面圆盘，否则隐藏', () => {
  const probe = createProbe();
  const caps = [];
  probe.root.traverse(node => { if (node.isMesh && node.material.uniforms?.mode) caps.push(node); });
  assert.equal(caps.length, 7, '行星 1 个、每颗太阳内核与气层各 1 个');
  assert.ok(caps.every(c => !c.visible));
  probe.pose({ slice: 0.5 });
  const planetCap = probe.parts[1].children.find(c => c.material.uniforms?.mode);
  assert.ok(planetCap.visible);
  assert.ok(Math.abs(planetCap.scale.x - PLANET.radius) < 1e-9);
  probe.pose({});
  assert.ok(caps.every(c => !c.visible));
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 1, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 1));
  assert.equal(probe.parts[1].scale.x, 1);
  assert.equal(probe.parts[1].position.length(), 0);
  probe.pose({ isolated: 1, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
