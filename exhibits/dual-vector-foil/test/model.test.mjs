import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor, sinkFor } from '../src/model.mjs';
import { BOAT, FOIL, HULL } from '../src/layout.mjs';

test('部件目录：5 组部件，编号 01–05 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 5);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05']);
  assert.deepEqual(catalog.map(p => p.title), ['二向箔', '封装力场', '歌者的力场触角', '监视太空艇', '二维跌落面']);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
  for (const part of catalog.slice(1)) assert.ok(part.note.includes('推演'), `${part.title} 注记应说明外形为推演`);
});

test('部件目录：唯一出现的尺寸是原著给出的纸条长宽，且模型保持 8.5 : 5.2 的比例', () => {
  for (const part of catalog) {
    const sizes = (part.detail + part.note).match(/[\d.]+\s*(米|公里|千米|厘米)/g) ?? [];
    for (const size of sizes) assert.ok(/^(8\.5|5\.2)\s*厘米$/.test(size), `${part.title} 出现了原著之外的尺寸：${size}`);
  }
  assert.match(catalog[0].detail, /8\.5 厘米/);
  assert.match(catalog[0].detail, /5\.2 厘米/);
  assert.ok(Math.abs(FOIL.width / FOIL.height - 8.5 / 5.2) < 1e-9);
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[3].position.y - catalog[3].travel[1] / 2) < 1e-9);
});

test('降维打击：关闭时太空艇只熔化艇底；开启后下沉更深；减少动态效果时深度固定', () => {
  assert.equal(sinkFor(0, 5, false), BOAT.rest);
  assert.equal(sinkFor(0, 5, true), BOAT.rest);
  const depths = Array.from({ length: 40 }, (_, k) => sinkFor(1, k * 0.3, false));
  assert.ok(Math.max(...depths) > BOAT.deep - 0.01 && Math.min(...depths) >= BOAT.rest - 1e-9);
  assert.equal(sinkFor(1, 1, true), sinkFor(1, 9.7, true));
  assert.ok(sinkFor(1, 1, true) > BOAT.rest + 0.05);
  const probe = createProbe();
  probe.pose({ effect: 1, time: 3, steady: true });
  assert.equal(probe.parts[3].children[0].position.y, -sinkFor(1, 3, true));
  probe.pose({});
  assert.equal(probe.parts[3].children[0].position.y, -BOAT.rest);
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

test('拾取：拆解 100% 时 5 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.25, -0.45, -1).normalize(), [-2.6, 2.2, -1.2, 2.6]);
  for (let i = 0; i < 5; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正对纸条的射线未剖切时命中封装力场，剖切 50% 时穿过切口选中纸条', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(FOIL.center[0], FOIL.center[1], 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 1);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 0);
});

test('拾取：剖切后被剖掉的艇壳不拦截，射线落到舱内设备或后半艇壳', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0.42 * BOAT.scale, HULL.axis - 0.04, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const hits = ray.intersectObjects(probe.parts, true);
  assert.ok(hits[0].point.z > 0, '未剖切时第一个命中在剖面之前');
  assert.equal(probe.pick(ray), 3);
  const hull = probe.parts[3].children[0];
  const first = hits.find(h => h.object === hull && hull.worldToLocal(h.point.clone()).z <= 1e-5);
  assert.ok(first, '剖面之后应仍有太空艇的命中');
});

test('拾取：沉入平面以下的艇身不可拾取，射线落在平面上', () => {
  const probe = createProbe();
  // Grazing ray just under the plane surface through the boat's keel.
  const ray = new Raycaster(new Vector3(0.45, -0.004, 4), new Vector3(0, 0, -1));
  probe.pose({ effect: 1, steady: true });
  probe.root.updateMatrixWorld(true);
  assert.notEqual(probe.pick(ray), 3);
  const down = new Raycaster(new Vector3(0.45, 2, -0.02), new Vector3(0, -1, 0));
  assert.equal(probe.pick(down), 3, '从正上方仍能点中太空艇顶部');
});

test('拾取：平面渐隐的外缘不可拾取', () => {
  const probe = createProbe();
  probe.root.updateMatrixWorld(true);
  const down = z => probe.pick(new Raycaster(new Vector3(0.0001, 1, z), new Vector3(0, -1, 0)));
  assert.equal(down(-1.2), 4);
  assert.equal(down(-1.43), -1);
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
