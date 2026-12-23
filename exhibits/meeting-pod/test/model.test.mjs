import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), ['球形舱体', '透明舷窗', '智子显示球', '舷窗三色灯', '乘员座椅', '展台']);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演') || part.tag === '原著设定', `${part.title} 注记应说明推演或标明原著设定`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：原著要点落在对应部件上', () => {
  assert.match(catalog[0].detail, /球形/);
  assert.match(catalog[1].detail, /全透明/);
  assert.match(catalog[2].detail, /三四米/);
  assert.match(catalog[3].detail, /绿灯/);
  assert.match(catalog[3].detail, /黄灯/);
  assert.equal(catalog[3].tag, '原著设定');
  for (const i of [4, 5]) assert.equal(catalog[i].tag, '同人推演', `${catalog[i].title} 原著无描写，应标为同人推演`);
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，舱体保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[0].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[1].position.y - catalog[1].travel[1] / 2) < 1e-9);
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.03) {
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
  const found = sweep(probe, new Vector3(0.25, -0.3, -1).normalize(), [-1.6, 2.6, -1.5, 1.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：整体正视时舱体、舷窗、智子球、三色灯与展台都能选中；座椅在剖开后可选中', () => {
  const probe = createProbe();
  probe.pose();
  const found = sweep(probe, new Vector3(-0.15, -0.28, -1).normalize(), [-1.2, 2.1, -0.9, 1.0]);
  for (const i of [0, 1, 2, 3, 5]) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
  probe.pose({ slice: 0.5 });
  const cut = sweep(probe, new Vector3(0, 0, -1), [-0.3, 0.3, -0.4, 0.4], 0.02);
  assert.ok(cut.has(4), '剖切后座椅应可被拾取');
});

function seatRay() {
  const direction = new Vector3(0, 0, -1);
  return new Raycaster(new Vector3(0.1, -0.16, 6), direction);
}

test('拾取：未剖切时射线先碰到透明舷窗；剖切 50% 时穿过切口选中舱内', () => {
  const probe = createProbe();
  const ray = seatRay();
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 1);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.ok(Math.abs(cutFor(0.5) + 0.02) < 1e-9);
  const hit = probe.pick(ray);
  assert.ok(hit === 4 || hit === 0, `剖切后应命中舱内，实际 ${hit}`);
});

test('拾取：剖切后被剖掉的舷窗不拦截，第一个有效命中在剖面之后', () => {
  const probe = createProbe();
  const ray = seatRay();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const hits = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index !== undefined);
  assert.ok(hits[0].point.z > 1e-3, '未过滤时最前面的命中应在剖面之前');
  const valid = hits.find(h => h.object.worldToLocal(h.point.clone()).z <= 1e-5);
  assert.ok(valid && valid.point.z <= 1e-5);
  assert.equal(valid.object.userData.index, probe.pick(ray));
});

test('拾取：剖切 100% 时整件模型都在剖面之前，射线拾取不到任何部件', () => {
  const probe = createProbe();
  probe.pose({ slice: 1 });
  const found = sweep(probe, new Vector3(0, 0, -1), [-1.2, 2.0, -0.8, 0.9], 0.06);
  assert.deepEqual([...found], [-1]);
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

test('材质：透明舷窗带有可拾取的玻璃网格，部件网格都标了序号', () => {
  const probe = createProbe();
  const meshes = probe.parts[1].children.filter(c => c.isMesh);
  assert.equal(meshes.length, 2, '舷窗应有实体框与玻璃两个网格');
  assert.ok(meshes.some(m => m.material.transparent));
  probe.parts.forEach((part, i) => {
    for (const mesh of part.children) {
      if (mesh.userData.index === undefined) continue;
      assert.equal(mesh.userData.index, i);
    }
  });
});
