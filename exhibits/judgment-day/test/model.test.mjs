import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe } from '../src/model.mjs';
import { BANDS, bandRange, shiftOf } from '../src/layout.mjs';

const SHIP = [1, 2, 3, 4, 5];
const slabsOf = part => part.children.filter(child => child.userData.band);
const bodiesOf = part => part.children.filter(child => child.userData.body);

function pickAt(probe, origin, direction) {
  probe.root.updateMatrixWorld(true);
  return probe.pick(new Raycaster(origin, direction.clone().normalize()));
}

test('往复：拆合、剖切、开关、隔离 4 次后无漂移', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件按 travel × spread 位移，6 组部件都能被射线拾取', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(Math.abs(part.position.x - catalog[i].travel[0]) < 1e-9, `${catalog[i].digit} x 位移错误`);
    assert.ok(Math.abs(part.position.y - catalog[i].travel[1]) < 1e-9, `${catalog[i].digit} y 位移错误`);
  });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const direction = new Vector3(-0.35, -0.45, -1).normalize();
  const found = new Set();
  for (let x = -2.6; x <= 2.6; x += 0.05) {
    for (let y = -0.8; y <= 2.6; y += 0.05) {
      ray.set(new Vector3(x, y, 3).addScaledVector(direction, -1), direction);
      found.add(probe.pick(ray));
    }
  }
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('剖视拾取：斜射向机房的射线，未剖切时命中中段船壳，剖切 50% 时命中计算机中心', () => {
  const probe = createProbe();
  const origin = new Vector3(-0.6, 0.6, 1.2), direction = new Vector3(0, -0.55, -1.2);
  probe.pose();
  assert.equal(pickAt(probe, origin, direction), 4);
  probe.pose({ slice: 0.5 });
  assert.equal(pickAt(probe, origin, direction), 3);
});

test('水体封口：半透明水体不拦截点击，射线穿过它命中后面的船壳', () => {
  const probe = createProbe();
  probe.pose({ slice: (1.2 - 0.5) / 2.4 });
  const ghost = probe.parts[0].children.find(child => child.userData.ghost);
  assert.ok(ghost && ghost.visible, '剖切穿过水道时应显示水体封口');
  const origin = new Vector3(-0.6, -0.1, 3), direction = new Vector3(0, 0, -1);
  probe.root.updateMatrixWorld(true);
  const hit = new Raycaster(origin, direction).intersectObject(ghost)[0];
  assert.ok(hit && Math.abs(hit.point.z - 0.5) < 1e-6, '射线应先经过水体封口');
  assert.equal(pickAt(probe, origin, direction), 4);
  probe.pose();
  assert.equal(ghost.visible, false);
});

test('地层封口：剖切时位于 z = cutZ，可拾取为 01', () => {
  const probe = createProbe();
  const cap = probe.parts[0].children.find(child => child.userData.cap);
  probe.pose();
  assert.equal(cap.visible, false);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const origin = new Vector3(0.3, -0.4, 3), direction = new Vector3(0, 0, -1);
  const hit = new Raycaster(origin, direction).intersectObject(cap)[0];
  assert.ok(hit && Math.abs(hit.point.z) < 1e-6);
  assert.equal(pickAt(probe, origin, direction), 0);
});

test('水线补面：船体抬起或运河单件查看时补上水面上的船形孔，复位后隐藏', () => {
  const probe = createProbe();
  const filler = probe.parts[0].children.find(child => child.userData.filler);
  assert.ok(filler, '缺少水线补面');
  probe.pose();
  assert.equal(filler.visible, false);
  probe.pose({ spread: 1 });
  assert.equal(filler.visible, true);
  assert.equal(pickAt(probe, new Vector3(0, 2, 0), new Vector3(0, -1, 0)), 1, '拆解时射线先命中抬起的船首段');
  probe.pose({ isolated: 0, isolation: 1 });
  assert.equal(filler.visible, true);
  assert.equal(pickAt(probe, new Vector3(0, 2, 0), new Vector3(0, -1, 0)), 0, '船体隐去后水面应可拾取');
  probe.pose({});
  assert.equal(filler.visible, false);
});

test('单件隔离：其余部件缩小并隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.equal(probe.parts[2].position.length(), 0);
});

test('古筝行动：船体部件切成薄层，每层只含本层三角形，位移随高度单调递增', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, steady: true });
  for (const i of SHIP) {
    const part = probe.parts[i];
    for (const body of bodiesOf(part)) assert.equal(body.visible, false, `${catalog[i].digit} 原网格应隐藏`);
    const slabs = slabsOf(part);
    assert.ok(slabs.length >= 3, `${catalog[i].digit} 薄层过少`);
    let last = -1;
    for (const slab of slabs.sort((a, b) => a.userData.k - b.userData.k)) {
      const { k, band: [lo, hi] } = slab.userData;
      assert.deepEqual([lo, hi], bandRange(k));
      assert.ok(slab.visible);
      assert.ok(Math.abs(slab.position.x - shiftOf(k)) < 1e-9, `第 ${k} 层位移错误`);
      assert.ok(slab.position.x >= last);
      last = slab.position.x;
      const y = slab.geometry.getAttribute('position'), index = slab.geometry.index;
      for (let t = 0; t < index.count; t += 3) {
        const ys = [0, 1, 2].map(j => y.getY(index.getX(t + j)));
        assert.ok(Math.max(...ys) >= lo - 1e-6 && Math.min(...ys) <= hi + 1e-6, `第 ${k} 层含有无关三角形`);
      }
    }
  }
  const bottom = slabsOf(probe.parts[4]).find(slab => slab.userData.k === 0);
  assert.equal(bottom.position.x, 0, '最低细丝以下的部分不应移动');
  assert.equal(shiftOf(0), 0);
  assert.ok(shiftOf(BANDS - 1) > 0.2);
});

test('古筝行动：未减少动态效果时薄层随时间滑移，最终到达满位移', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, time: 5 });
  const top = slabsOf(probe.parts[2]).reduce((a, b) => (a.userData.k > b.userData.k ? a : b));
  assert.ok(top.position.x < 1e-6, '开启瞬间不应已经滑开');
  probe.pose({ effect: 1, time: 5.8 });
  const mid = top.position.x;
  assert.ok(mid > 0 && mid < shiftOf(top.userData.k));
  probe.pose({ effect: 1, time: 12 });
  assert.ok(Math.abs(top.position.x - shiftOf(top.userData.k)) < 1e-9);
});

test('古筝行动：切片后拾取跟随错开后的薄层，空出的位置不再命中', () => {
  const probe = createProbe();
  const direction = new Vector3(0, 0, -1);
  const vacated = new Vector3(-0.7, 0.48, 3), shifted = new Vector3(-0.32, 0.48, 3);
  probe.pose();
  assert.equal(pickAt(probe, vacated, direction), 2);
  assert.equal(pickAt(probe, shifted, direction), -1);
  probe.pose({ effect: 1, steady: true });
  assert.equal(pickAt(probe, vacated, direction), -1);
  assert.equal(pickAt(probe, shifted, direction), 2);
});

test('古筝行动：关闭后恢复完整船体，薄层全部隐藏并归位', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, steady: true, spread: 0.5 });
  probe.pose({});
  for (const i of SHIP) {
    for (const body of bodiesOf(probe.parts[i])) assert.equal(body.visible, true);
    for (const slab of slabsOf(probe.parts[i])) {
      assert.equal(slab.visible, false);
      assert.equal(slab.position.x, 0);
    }
  }
});
