import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '铜质外壳', '石膏内壳与星孔', '萤火冷光源', '齿轮托架', '记录员滑轮架', '方坑与人力转盘'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些细节为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：唯一出现的尺寸是原著写明的“直径两米左右”', () => {
  for (const part of catalog) {
    const body = part.detail + part.note;
    assert.ok(!/\d\s*(米|公里|千米|厘米|m\b|km\b)/.test(body), `${part.title} 出现了阿拉伯数字尺寸`);
    for (const match of body.matchAll(/[一二两三四五六七八九十百千]+(米|公里|厘米)/g)) {
      assert.equal(match[0], '两米', `${part.title} 出现原著未写的尺寸 ${match[0]}`);
    }
  }
  assert.match(catalog[0].detail, /直径两米左右/);
});

test('往复：拆解、剖切、隔离、运转 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[0].position.x - catalog[0].travel[0] / 2) < 1e-9);
});

test('运转：只在点燃太阳时累积相位，减少动态效果时静止，time 归零即复位', () => {
  const probe = createProbe();
  const gear = probe.parts[3].userData.pieces[1];
  const rest = gear.matrix.clone();
  probe.pose({ effect: 0, time: 1 });
  probe.pose({ effect: 0, time: 1.05 });
  assert.ok(gear.matrix.equals(rest), '熄灭时齿轮不应转动');
  probe.pose({ effect: 1, time: 1.1, steady: true });
  probe.pose({ effect: 1, time: 1.15, steady: true });
  assert.ok(gear.matrix.equals(rest), '减少动态效果时齿轮不应转动');
  for (let t = 1.2; t < 3; t += 0.05) probe.pose({ effect: 1, time: t });
  assert.ok(!gear.matrix.equals(rest), '点燃后齿轮应转动');
  const shell = probe.parts[0].userData.pieces[0].matrix;
  assert.ok(Math.abs(shell.getMaxScaleOnAxis() - 1) > 1e-6, '外壳应缓慢收缩');
  probe.pose({});
  assert.ok(gear.matrix.equals(rest));
});

function sweep(probe, direction, range, step = 0.03) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const [x0, x1, y0, y1] = range;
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
  const found = sweep(probe, new Vector3(0.2, -0.3, -1).normalize(), [-3.6, 2.4, -3.2, 2], 0.025);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

const at = (x, y) => new Raycaster(new Vector3(x, y, 6), new Vector3(0, 0, -1));
function pickAt(probe, state, x, y) {
  probe.pose(state);
  probe.root.updateMatrixWorld(true);
  return probe.pick(at(x, y));
}

test('拾取：未剖切时射线落在铜壳上，剖切 50% 后穿过切口落到内壳后半球', () => {
  const probe = createProbe();
  assert.equal(cutFor(0.5), 0);
  assert.equal(pickAt(probe, {}, 0.3, 0.45), 0);
  assert.equal(pickAt(probe, { slice: 0.5 }, 0.3, 0.45), 1);
});

test('拾取：剖切 50% 后正对球心的射线选中记录员，与画面一致', () => {
  const probe = createProbe();
  assert.equal(pickAt(probe, {}, -0.056, 0.0), 0);
  assert.equal(pickAt(probe, { slice: 0.5 }, -0.056, 0.0), 4);
  assert.equal(pickAt(probe, { slice: 0.5 }, 0, -1.95), 5, '剖开后可以看到坑底');
});

test('拾取：运转中的剖切判定在部件坐标系中进行，被剖掉的一侧不拦截', () => {
  const probe = createProbe();
  for (let t = 0.05; t < 20; t += 0.05) probe.pose({ effect: 1, time: t, slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = at(0.3, 0.45);
  const hits = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index !== undefined);
  const first = hits.find(h => probe.parts[h.object.userData.index].worldToLocal(h.point.clone()).z <= 1e-5);
  assert.equal(probe.pick(ray), first.object.userData.index);
  assert.ok(first.point.z <= 1e-5);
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
