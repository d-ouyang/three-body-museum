import test from 'node:test';
import assert from 'node:assert/strict';
import { Quaternion, Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { CANOPY_OPEN_ANGLE, canopyMatrix, catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), ['透明舱盖', '舱体与卧床', '体外循环系统', '冷却机组', '控制面板', '底座']);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：原著要点落在对应部件上，且不出现尺寸数字', () => {
  assert.match(catalog[1].detail, /零下五十摄氏度/);
  assert.match(catalog[2].detail, /不冻的液体/);
  assert.match(catalog[3].detail, /三吨/);
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|厘米|公里|千米|m\b|cm\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
  for (const i of [0, 4, 5]) assert.equal(catalog[i].tag, '同人推演', `${catalog[i].title} 原著无描写，应标为同人推演`);
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，舱体保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    const expected = i === 0 ? new Vector3().setFromMatrixPosition(canopyMatrix(1)) : new Vector3(...catalog[i].travel);
    assert.ok(part.position.distanceTo(expected) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[0].quaternion.angleTo(new Quaternion()) - Math.abs(CANOPY_OPEN_ANGLE) / 2) < 1e-9);
  const half = new Vector3().setFromMatrixPosition(canopyMatrix(0.5));
  assert.ok(probe.parts[0].position.distanceTo(half) < 1e-9);
  assert.ok(probe.guides.visible && probe.guides.isLineSegments);
  probe.pose({ spread: 0 });
  assert.ok(!probe.guides.visible && Math.abs(probe.parts[0].quaternion.angleTo(new Quaternion())) < 1e-9);
  assert.equal(probe.parts[0].position.length(), 0);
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
  const found = sweep(probe, new Vector3(0.3, -0.35, -1).normalize(), [-2.6, 2.6, -1.6, 1.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：整体正视时 6 组部件也都能选中', () => {
  const probe = createProbe();
  probe.pose();
  const found = sweep(probe, new Vector3(-0.2, -0.45, -1).normalize(), [-2, 2, -1.2, 1.2]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

// Oblique ray from above the front aimed at the sleeper's torso, behind the
// centre plane.
function torsoRay() {
  const direction = new Vector3(0, -0.6, -1).normalize();
  return new Raycaster(new Vector3(0.24, -0.095, -0.05).addScaledVector(direction, -6), direction);
}

test('拾取：未剖切时射线先碰到舱盖；剖切 50% 时穿过切口选中冬眠者所在的舱体', () => {
  const probe = createProbe();
  const ray = torsoRay();
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 1);
});

test('拾取：剖切后被剖掉的舱盖与舱壁不拦截，第一个有效命中在剖面之后', () => {
  const probe = createProbe();
  const ray = torsoRay();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const hits = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index !== undefined);
  assert.ok(hits[0].point.z > 1e-3, '未剖切时最前面的命中应在剖面之前');
  const valid = hits.find(h => h.object.worldToLocal(h.point.clone()).z <= 1e-5);
  assert.ok(valid && valid.point.z <= 1e-5);
  assert.equal(valid.object.userData.index, probe.pick(ray));
});

test('拾取：剖切 100% 时整件模型都在剖面之前，射线拾取不到任何部件', () => {
  const probe = createProbe();
  probe.pose({ slice: 1 });
  const found = sweep(probe, new Vector3(0, 0, -1), [-1.8, 1.8, -0.8, 0.8], 0.05);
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

test('材质：舱盖与储液柱带有可拾取的玻璃网格，部件网格都标了序号', () => {
  const probe = createProbe();
  for (const i of [0, 2]) {
    const meshes = probe.parts[i].children.filter(c => c.isMesh);
    assert.equal(meshes.length, 2, `${catalog[i].digit} 应有实体与玻璃两个网格`);
    assert.ok(meshes.some(m => m.material.transparent));
  }
  probe.parts.forEach((part, i) => {
    for (const mesh of part.children) assert.equal(mesh.userData.index, i);
  });
});
