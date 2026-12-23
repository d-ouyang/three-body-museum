import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor, filmScale } from '../src/model.mjs';
import { FILM, SOPHON } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '智子 · 镜面球体', '二维质子平面', '微观集成电路', '蚀刻飞船', '三维展开的镜面几何体', '环形粒子加速器'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：不把具体尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|公里|千米|光时|m\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移，可见性复原（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('部件与目录一一对应：每个部件组的网格都标记了自己的序号', () => {
  const probe = createProbe();
  assert.equal(probe.parts.length, catalog.length);
  probe.parts.forEach((part, i) => {
    const meshes = part.children.filter(child => child.isMesh);
    assert.ok(meshes.length > 0);
    for (const mesh of meshes) assert.equal(mesh.userData.index, i);
  });
});

test('二维展开：开关开启时镜膜与电路铺开，关闭时收拢进镜面球并隐藏', () => {
  const probe = createProbe();
  const [, film, circuit] = probe.parts;
  const sheet = part => part.children.find(child => child.isMesh);
  probe.pose({ effect: 1 });
  assert.equal(sheet(film).scale.x, 1);
  assert.equal(sheet(circuit).scale.x, 1);
  assert.ok(sheet(film).visible && sheet(circuit).visible);
  probe.pose({ effect: 0 });
  assert.ok(!sheet(film).visible && !sheet(circuit).visible);
  assert.ok(FILM.outer * filmScale(0) < SOPHON.radius, '收拢后的镜膜应完全藏在球内');
});

test('二维展开：允许动画时镜膜匀速展开，减少动态效果时立即到位', () => {
  const probe = createProbe();
  const film = probe.parts[1].children[0];
  probe.pose({ effect: 0, time: 1 });
  probe.pose({ effect: 1, time: 1.1 });
  assert.ok(probe.busy() && probe.unfold() > 0 && probe.unfold() < 0.2, '展开应逐步进行');
  for (let t = 1.2; t < 3.5; t += 0.1) probe.pose({ effect: 1, time: t });
  assert.equal(probe.unfold(), 1);
  assert.ok(!probe.busy());
  probe.pose({ effect: 0, time: 3.6, steady: true });
  assert.equal(probe.unfold(), 0);
  assert.ok(!film.visible);
});

test('拆解与单件：镜膜在拆解或单独查看镜膜、电路时总会铺开', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  assert.equal(probe.unfold(), 1);
  probe.pose({ isolated: 2, isolation: 1 });
  assert.equal(probe.unfold(), 1);
  probe.pose({ isolated: 4, isolation: 1 });
  assert.equal(probe.unfold(), 0);
});

test('拆解：部件组位移等于 travel × spread，智子保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[0].position.length(), 0);
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.035) {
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
  const found = sweep(probe, new Vector3(0.3, -0.4, -1).normalize(), [-2, 2, -1.2, 2]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：收拢状态下镜膜与电路不可见，也不可拾取', () => {
  const probe = createProbe();
  probe.pose({ effect: 0 });
  const found = sweep(probe, new Vector3(0.2, -0.6, -1).normalize(), [-2, 2, -1.2, 2]);
  assert.ok(!found.has(1) && !found.has(2));
  assert.ok(found.has(0));
});

test('剖视：正对球心的射线未剖切时命中镜面球，剖切 50% 时穿过切口仍命中球体内部', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0.01, 0.12, 5), new Vector3(0, 0, -1));
  probe.pose({ effect: 1 });
  probe.root.updateMatrixWorld(true);
  const first = ray.intersectObjects(probe.parts, true)[0];
  assert.ok(first.point.z > 0.2, '未剖切时先命中球面');
  assert.equal(probe.pick(ray), 0);
  probe.pose({ effect: 1, slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 0);
});

test('剖视：被剖掉的部分不拦截拾取，射线落到剖面之后的部件', () => {
  const probe = createProbe();
  // Straight down onto the film in front of the sphere: before the cut it
  // hits the film/circuit; once the cut passes behind it, nothing is there.
  const ray = new Raycaster(new Vector3(0.05, 3, 0.9), new Vector3(0, -1, 0));
  probe.pose({ effect: 1 });
  probe.root.updateMatrixWorld(true);
  assert.ok([1, 2].includes(probe.pick(ray)));
  probe.pose({ effect: 1, slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), -1);

  // A level ray through the front geometry lands behind the plane.
  const level = new Raycaster(new Vector3(0, 0.003, 5), new Vector3(0, 0, -1));
  probe.pose({ effect: 1, slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const hit = level.intersectObjects(probe.parts, true).find(h => {
    const index = h.object.userData.index;
    return index !== undefined && probe.parts[index].worldToLocal(h.point.clone()).z <= 1e-5;
  });
  assert.ok(hit, '剖面之后应有命中');
  assert.equal(probe.pick(level), hit.object.userData.index);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].scale.x, 1);
  assert.equal(probe.parts[3].position.length(), 0);
  probe.pose({ isolated: 3, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});

test('镜面几何体：允许动画时缓慢自转，减少动态效果时静止', () => {
  const probe = createProbe();
  const spinning = probe.parts[4].children.filter(m => m.userData.spin);
  assert.ok(spinning.length >= 6);
  probe.pose({ effect: 1, time: 5 });
  assert.ok(spinning.some(m => m.quaternion.w < 0.999));
  probe.pose({ effect: 1, time: 5, steady: true });
  assert.ok(spinning.every(m => m.quaternion.w === 1));
});
