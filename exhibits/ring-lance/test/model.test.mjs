import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06，来源与档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '中央环阵', '球形核心舱', '前矛主炮组', '球形贮舱群', '聚合推进舱', '散热稳定翼'
  ]);
  for (const part of catalog) {
    assert.equal(part.tag, '同人重制');
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明为推演`);
    assert.ok(Array.isArray(part.travel) || part.travel?.isVector3, `${part.title} 缺少拆解位移`);
    assert.equal(part.travel.toArray().length, 3);
  }
});

test('部件目录：不把具体尺寸数字当作事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d+\s*(米|公里|千米|m\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，中央环阵保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(catalog[i].travel) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[0].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[1].position.y - catalog[1].travel.y / 2) < 1e-9);
  assert.ok(Math.abs(probe.parts[4].position.x - catalog[4].travel.x / 2) < 1e-9);
});

const aim = (probe, x, y, z = 3) => {
  const ray = new Raycaster(new Vector3(x, y, z), new Vector3(0, 0, -1));
  probe.root.updateMatrixWorld(true);
  return probe.pick(ray);
};

test('拾取：拆解 100% 时 6 组部件都能被选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  assert.equal(aim(probe, 0, 0.4), 0, '中央环阵');
  assert.equal(aim(probe, 0.02, 0.52 + 0.15), 1, '球形核心舱');
  assert.equal(aim(probe, 1.36, 0), 2, '前矛主炮组');
  assert.equal(aim(probe, -0.785, 0.108), 3, '球形贮舱群');
  assert.equal(aim(probe, -1.83, 0), 4, '聚合推进舱');
  assert.equal(aim(probe, -0.47, -0.712), 5, '散热稳定翼');
});

test('径向楔形剖视：50% 时前半壳被删，拾取落到后半球', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  assert.ok(Math.abs(cutFor(0.5)) < 1e-9);
  // Front face of the core sphere (y = .18, z > 0) is cut away; pick reaches
  // the remaining far side (z < 0) on the same part.
  assert.equal(aim(probe, 0.02, 0.18), 1);
  const ray = new Raycaster(new Vector3(0.02, 0.18, 4), new Vector3(0, 0, -1));
  probe.root.updateMatrixWorld(true);
  const raw = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index !== undefined);
  assert.ok(raw.length > 0);
  const firstLocal = raw[0].object.worldToLocal(raw[0].point.clone());
  assert.ok(firstLocal.z > 0, '未剖切时首命中应在前半球');
  // At a full cut the ring band and outer shells are removed entirely.
  probe.pose({ slice: 1 });
  assert.equal(cutFor(1), -1);
  assert.equal(aim(probe, 0, 0.56), -1);
});

test('剖视内置设备：剖切时仍可选中核心内部与前矛导轨而不被外壳遮挡', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  // The barrel shell at x = 1.02 is cut open; the charged central conduit
  // behind it remains pickable on the same part.
  assert.equal(aim(probe, 1.02, 0), 2);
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
