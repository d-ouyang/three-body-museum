import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor, motionFor, STILL } from '../src/model.mjs';
import { restPosition } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '金属基座', '控制与电源舱', '磁悬浮线圈阵列', '定位支架', '两颗普通银球', '核弹银球'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
    assert.ok(!/\d\s*(米|厘米|公里|千米|m\b|cm\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，基座保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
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
  const found = sweep(probe, new Vector3(0.3, -0.25, -1).normalize(), [-2.4, 2.6, -0.4, 2.4]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：整体视图里射线打在基座外壁；剖切 50% 后同一条射线穿过切口选中控制舱', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0.08, 0.235, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 1);
});

test('拾取：剖切 50% 时射线命中被切开的银球，剖到 80% 后球的剩余部分已被切掉，射线落到后方立柱或落空', () => {
  const probe = createProbe();
  const [x, y] = restPosition(2);
  const ray = new Raycaster(new Vector3(x + 0.01, y + 0.01, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 5);
  probe.pose({ slice: 0.8 });
  probe.root.updateMatrixWorld(true);
  assert.notEqual(probe.pick(ray), 5);
});

test('拾取：剖视后拾取与画面一致——命中点都位于剖面之后', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const direction = new Vector3(0.2, -0.15, -1).normalize();
  const local = new Vector3();
  let checked = 0;
  for (let x = -0.7; x <= 0.7; x += 0.05) {
    for (let y = 0; y <= 1.85; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      const id = probe.pick(ray);
      if (id < 0) continue;
      const hit = ray.intersectObjects(probe.parts, true).find(h => {
        if (h.object.userData.index === undefined) return false;
        probe.parts[h.object.userData.index].worldToLocal(local.copy(h.point));
        return local.z <= 1e-5;
      });
      assert.equal(hit.object.userData.index, id);
      checked++;
    }
  }
  assert.ok(checked > 100);
});

test('三体运动：开启后银球离开初始构型，拾取跟随球的实际位置；剖视、拆解与隔离时回到初始构型', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, steady: true });
  const moved = probe.balls[2].position.clone();
  assert.ok(moved.distanceTo(new Vector3(...restPosition(2))) > 0.05, '核弹球应已离开初始位置');
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(moved.x + 0.01, moved.y + 0.01, 4), new Vector3(0, 0, -1));
  const id = probe.pick(ray);
  assert.ok(id === 5 || id === 4, '射线应命中飞行中的银球');

  assert.equal(motionFor({ effect: 1, slice: 0.5 }), 0);
  assert.equal(motionFor({ effect: 1, spread: 1 }), 0);
  assert.equal(motionFor({ effect: 1, isolation: 1 }), 0);
  for (const state of [{ slice: 0.5 }, { spread: 1 }, { isolated: 2, isolation: 1 }]) {
    probe.pose({ effect: 1, steady: true, ...state });
    probe.balls.forEach((ball, b) => assert.ok(ball.position.distanceTo(new Vector3(...restPosition(b))) < 1e-9));
  }
});

test('三体运动：减少动态效果时画面停在固定时刻，不随时间变化', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, steady: true, time: 0 });
  const a = probe.balls.map(ball => ball.position.clone());
  probe.pose({ effect: 1, steady: true, time: 8.4 });
  probe.balls.forEach((ball, b) => assert.ok(ball.position.distanceTo(a[b]) < 1e-12));
  assert.ok(Math.abs(probe.orbits.time - STILL) < 1e-9);
});

test('三体运动：正常模式下随时间推进，关闭后回到初始构型', () => {
  const probe = createProbe();
  for (let t = 0; t <= 2; t += 1 / 60) probe.pose({ effect: 1, time: t });
  assert.ok(probe.orbits.time > 1.9);
  assert.ok(probe.balls[0].position.distanceTo(new Vector3(...restPosition(0))) > 0.02);
  probe.pose({ effect: 0, time: 2.1 });
  probe.balls.forEach((ball, b) => assert.ok(ball.position.distanceTo(new Vector3(...restPosition(b))) < 1e-9));
  assert.equal(probe.orbits.time, 0);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 5, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 5));
  assert.equal(probe.parts[5].scale.x, 1);
  assert.equal(probe.parts[5].position.length(), 0);
  probe.pose({ isolated: 5, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
