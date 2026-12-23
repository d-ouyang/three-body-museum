import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '全视角显示头盔', '感应服躯干', '压缩机温控背包', '感应手套', '感应护腿与靴', '人台与主机'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明外形为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
  assert.equal(catalog.filter(p => p.tag === '原著设定').length, 0, '原著没有描写外形，不应有部件整体标为原著设定');
});

test('部件目录：不把具体尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|厘米|公里|千米|m\b|cm\b|km\b|公斤|千克)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，人台与主机保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[5].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[1].position.x - catalog[1].travel[0] / 2) < 1e-9);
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

test('拾取：拆解 100% 时 6 组部件都能被正面与斜向射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  for (const direction of [new Vector3(0, 0, -1), new Vector3(0.35, -0.12, -1).normalize()]) {
    const found = sweep(probe, direction, [-1.7, 1.7, -1.3, 1.5]);
    for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
  }
});

test('剖视：剖切 50% 时剖面恰好在身体中线 x = 0，切掉人台右侧', () => {
  assert.equal(cutFor(0), 9);
  assert.equal(cutFor(0.5), 0);
  assert.ok(cutFor(1) < -0.5);
});

test('剖视拾取：侧面射线未剖切时命中袖管，剖切 50% 时穿过切口选中人台剖面', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-4, 0.3, 0.0), new Vector3(1, 0, 0));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 1);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 5);
});

test('剖视拾取：被切掉的一侧不可拾取，保留一侧照常拾取', () => {
  const probe = createProbe();
  const down = new Vector3(0, 0, -1);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(new Raycaster(new Vector3(-0.1, 0.1, 4), down)), -1, '右半身已切掉');
  assert.equal(probe.pick(new Raycaster(new Vector3(-0.327, -0.2, 4), down)), -1, '右手手套已切掉');
  assert.equal(probe.pick(new Raycaster(new Vector3(0.1, 0.1, 4), down)), 1);
  assert.equal(probe.pick(new Raycaster(new Vector3(0.327, -0.2, 4), down)), 3);
});

test('剖视拾取：任何射线选中的命中点都位于剖面保留一侧', () => {
  const probe = createProbe();
  for (const slice of [0.3, 0.5, 0.8]) {
    probe.pose({ slice });
    probe.root.updateMatrixWorld(true);
    const cut = cutFor(slice);
    const ray = new Raycaster();
    const direction = new Vector3(0.6, -0.15, -1).normalize();
    for (let x = -0.8; x <= 1; x += 0.07) {
      for (let y = -1.2; y <= 1; y += 0.07) {
        ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
        const id = probe.pick(ray);
        const valid = ray.intersectObjects(probe.parts, true).find(hit =>
          hit.object.userData.index !== undefined && -hit.object.worldToLocal(hit.point.clone()).x <= cut + 1e-5);
        assert.equal(id, valid ? valid.object.userData.index : -1);
      }
    }
  }
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.equal(probe.parts[2].position.length(), 0);
  probe.pose({ isolated: 2, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
