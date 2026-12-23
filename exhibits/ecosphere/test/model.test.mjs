import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { FISH_BALLS } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), ['透明球壳', '小太阳', '鱼群水球', '绿藻水球', '微型陆地', '漂流瓶']);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 20, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：只引用原著给出的数字，不编造尺寸', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|厘米|公里|千米|吨|克|m\b|cm\b|km\b|kg\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、漂流、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，玻璃半球上下分开', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  const [upper, lower] = probe.halves;
  assert.ok(upper.position.y > 0.5 && lower.position.y < -0.5, '半球应上下分开');
  probe.pose({});
  assert.ok(Math.abs(upper.position.y) + Math.abs(lower.position.y) < 1e-12, '合拢后半球应回到原位');
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.04) {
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
  const found = sweep(probe, new Vector3(0.2, -0.25, -1).normalize(), [-1.4, 2.6, -2.1, 2.5]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：整体视图里透明玻璃不挡点选，水球优先于外层玻璃', () => {
  const probe = createProbe();
  probe.root.updateMatrixWorld(true);
  const [x, y] = FISH_BALLS[0].c;
  assert.equal(probe.pick(new Raycaster(new Vector3(x, y, 4), new Vector3(0, 0, -1))), 2);
  assert.equal(probe.pick(new Raycaster(new Vector3(0.7, 0.6, 4), new Vector3(0, 0, -1))), 0);
  assert.equal(probe.pick(new Raycaster(new Vector3(0, 0.8, 4), new Vector3(0, 0, -1))), 1);
});

test('拾取：剖切后被剖掉的水球不再拦截，射线落到后方的球壁', () => {
  const probe = createProbe();
  const [x, y] = FISH_BALLS[1].c;
  const ray = new Raycaster(new Vector3(x, y, 4), new Vector3(0, 0, -1));
  probe.pose();
  assert.equal(probe.pick(ray), 2);
  probe.pose({ slice: 0.6 });
  assert.ok(cutFor(0.6) < FISH_BALLS[1].c[2] - FISH_BALLS[1].r);
  assert.equal(probe.pick(ray), 0);
});

test('拾取：剖切 50% 时每个命中点都在剖面之后，截面盖板不可拾取', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const shown = probe.caps.filter(cap => cap.visible);
  assert.ok(shown.length >= 4, '50% 剖切应露出玻璃壁与多个水球的截面');
  const ray = new Raycaster();
  for (const cap of shown) {
    ray.set(cap.position.clone().setZ(4), new Vector3(0, 0, -1));
    assert.equal(ray.intersectObject(cap).length, 0, '截面盖板必须不可拾取');
  }
  for (let x = -1; x <= 2; x += 0.1) {
    for (let y = -1; y <= 1; y += 0.1) {
      ray.set(new Vector3(x, y, 4), new Vector3(0, 0, -1));
      const hit = ray.intersectObjects(probe.parts, true).find(h => h.object.userData.index !== undefined && h.point.z <= 1e-5);
      const id = probe.pick(ray);
      if (!hit) assert.equal(id, -1, `(${x.toFixed(1)}, ${y.toFixed(1)}) 剖面后没有实体却被拾取`);
      else assert.notEqual(id, -1, `(${x.toFixed(1)}, ${y.toFixed(1)}) 剖面后的实体未被拾取`);
    }
  }
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].scale.x, 1);
  assert.ok(probe.parts[3].position.length() < 1e-12);
  probe.pose({ isolated: 3, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});

test('漂流：小鱼游动、跃水，露珠飘起；关闭后回到原位', () => {
  const probe = createProbe();
  const jumper = probe.swimmers.at(-1);
  const rest = probe.swimmers.map(f => f.position.clone());
  const dew = probe.drop.position.clone();
  probe.pose({ effect: 1, time: 0.44 * 11 });
  const ball = new Vector3(...FISH_BALLS[0].c), other = new Vector3(...FISH_BALLS[1].c);
  const outside = jumper.position.distanceTo(ball) > FISH_BALLS[0].r && jumper.position.distanceTo(other) > FISH_BALLS[1].r;
  assert.ok(outside, '跃水的小鱼应在两只水球之间的空中');
  assert.ok(probe.swimmers.some((f, i) => f.position.distanceTo(rest[i]) > 0.02), '小鱼应游动');
  probe.pose({ effect: 1, time: 3.5 });
  assert.ok(probe.drop.position.y > dew.y + 0.05, '露珠应离开草叶飘起');
  probe.pose({});
  probe.swimmers.forEach((f, i) => assert.ok(f.position.distanceTo(rest[i]) < 1e-12));
  assert.ok(probe.drop.position.distanceTo(dew) < 1e-12);
});

test('漂流：减少动态效果时姿态不随时间变化', () => {
  const probe = createProbe();
  const capture = () => {
    probe.root.updateMatrixWorld(true);
    const values = [];
    probe.root.traverse(node => values.push(...node.matrixWorld.elements));
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 8.3, steady: true });
  assert.deepEqual(capture(), a);
});
