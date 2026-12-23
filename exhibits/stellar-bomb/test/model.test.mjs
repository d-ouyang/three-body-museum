import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '油膜物质包裹层', '恒星型氢弹弹体', '恒星结构聚变芯', '等离子发动机', '摇篮信号接收器', '释放机械臂'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
  assert.equal(catalog[5].tag, '同人推演');
});

test('部件 + createProbe：parts 与 catalog 一一对应，部件网格带序号', () => {
  const probe = createProbe();
  assert.equal(probe.parts.length, catalog.length);
  probe.parts.forEach((part, i) => {
    const bodies = part.children.filter(c => c.isMesh && c.userData.index !== undefined);
    assert.equal(bodies.length, 1);
    assert.equal(bodies[0].userData.index, i);
  });
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，弹体保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0);
});

function sweep(probe, direction, [x0, x1, y0, y1]) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  for (let x = x0; x <= x1; x += 0.025) {
    for (let y = y0; y <= y1; y += 0.025) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  for (const direction of [new Vector3(0, 0, -1), new Vector3(0.25, -0.3, -1).normalize()]) {
    const found = sweep(probe, direction, [-3.4, 3.4, -2, 2]);
    for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
  }
});

function shoot(probe, x, y) {
  probe.root.updateMatrixWorld(true);
  return probe.pick(new Raycaster(new Vector3(x, y, 4), new Vector3(0, 0, -1)));
}

test('拾取：未剖切时透明油膜在最外层；剖切 50% 后穿过切口命中弹芯、弹体与油膜截面后的球壁', () => {
  const probe = createProbe();
  assert.equal(shoot(probe, 0.02, 0.02), 0);
  assert.equal(shoot(probe, 0.02, 0.6), 0);
  probe.pose({ slice: 0.5 });
  assert.equal(cutFor(0.5), 0);
  assert.equal(shoot(probe, 0.02, 0.02), 2, '正中应命中分层弹芯');
  assert.equal(shoot(probe, 0.02, 0.6), 1, '弹芯上方应命中弹体内壁');
  assert.equal(shoot(probe, 0.6, 0.3), 0, '弹体之外应命中油膜后半球');
  assert.equal(shoot(probe, 0.02, -1.25), 3);
  assert.equal(shoot(probe, -2.35, -0.3), 5);
});

test('剖切：油膜截面盖随剖切深度缩放，剖到球外时隐藏且不可拾取', () => {
  const probe = createProbe();
  const cap = probe.parts[0].children.find(c => c.userData.index === undefined);
  assert.ok(cap && !cap.visible);
  assert.notEqual(cap.raycast, probe.parts[0].children[0].raycast, '截面盖不可拾取');
  probe.pose({ slice: 0.5 });
  assert.ok(cap.visible && Math.abs(cap.scale.x - 1) < 1e-9 && cap.position.z === 0);
  probe.pose({ slice: 0.25 });
  assert.ok(cap.visible && cap.scale.x < 1 && cap.position.z > 0);
  probe.pose({ slice: 0.01 });
  assert.ok(!cap.visible);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  probe.pose({ isolated: 2, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
