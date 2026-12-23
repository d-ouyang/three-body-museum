import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { catalog, createProbe } from '../src/model.mjs';
import { BLOCK, heightAt, ROOF_LIFT, SITES } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '雷达峰顶与悬崖接地排', '巨型抛物面天线', '回转基座与俯仰机构',
    '发射主控室', '电容储能与变电站', '监听部与液氦接收核心'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.equal(typeof part.travel, 'number');
  }
});

function snapshot(probe) {
  const values = [];
  probe.root.updateMatrixWorld(true);
  probe.root.traverse(node => values.push(...node.matrixWorld.elements));
  return values;
}

test('拆解：竖直抬升 travel × spread，屋顶额外抬升，往复 4 次无漂移', () => {
  const probe = createProbe();
  const rest = snapshot(probe);
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(Math.abs(part.position.y - catalog[i].travel) < 1e-9, `${catalog[i].digit} 抬升错误`);
    assert.ok(Math.abs(part.position.x) < 1e-12 && Math.abs(part.position.z) < 1e-12, '拆解不应水平移动');
  });
  for (const i of [3, 5]) {
    const roof = probe.parts[i].children.find(child => child.userData.roof);
    assert.ok(roof, `${catalog[i].digit} 缺少独立屋顶`);
    assert.ok(Math.abs(roof.position.y - ROOF_LIFT) < 1e-9);
  }
  for (let round = 0; round < 4; round++) {
    probe.pose({ spread: 1, slice: 0.5, time: round, emission: 1 });
    probe.pose({ spread: 0.37, isolated: round + 1, isolation: 0.6 });
    probe.pose();
  }
  const back = snapshot(probe);
  assert.equal(back.length, rest.length);
  assert.ok(back.every((v, i) => Math.abs(v - rest[i]) < 1e-7), '往复拆合后出现漂移');
});

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const direction = new Vector3(-0.35, -0.45, -1).normalize();
  const found = new Set();
  for (let x = -2.2; x <= 2.2; x += 0.04) {
    for (let y = -0.8; y <= 2.6; y += 0.04) {
      ray.set(new Vector3(x, y, 3).addScaledVector(direction, -1), direction);
      found.add(probe.pick(ray));
    }
  }
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：低位射线未剖切时被围墙拦下，剖切 50% 时选中主控室', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(SITES.control.x, 0.04, 3), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 3);
});

test('剖面封口：剖切时切口处出现贴合地表的实心剖面，未剖切时隐藏', () => {
  const probe = createProbe();
  const cap = probe.parts[0].children.find(child => child.userData.cap);
  assert.ok(cap, '缺少剖面封口');
  probe.pose();
  assert.equal(cap.visible, false);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cap.visible, true);
  const ray = new Raycaster(new Vector3(0.3, -0.15, 3), new Vector3(0, 0, -1));
  const hit = ray.intersectObject(cap)[0];
  assert.ok(hit && Math.abs(hit.point.z) < 1e-3, '剖面应位于 z = cutZ');
  assert.equal(probe.pick(ray), 0);
  const ys = Array.from(cap.geometry.attributes.position.array).filter((_, i) => i % 3 === 1);
  assert.ok(Math.min(...ys) <= BLOCK.bottom + 1e-6);
  assert.ok(Math.abs(Math.max(...ys) - heightAt(0.5, 0)) < 0.02);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 1, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 1));
  assert.equal(probe.parts[1].scale.x, 1);
  assert.equal(probe.parts[1].position.y, 0);
});
