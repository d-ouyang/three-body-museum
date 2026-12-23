import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { AIRLOCK, MONO, SEAT, TUNNEL } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '黑色方碑', '“球”字之点：着陆场与箭头', '过渡舱与坡道', '刻字石壁隧洞', '擎火炬之手的十万年灯', '守墓人的座位'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
  assert.equal(catalog[5].tag, '同人推演', '守墓人的座位原著未写，应标为同人推演');
});

test('部件目录：不把方碑或隧洞的尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|公里|千米|m\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了阿拉伯数字尺寸`);
    assert.ok(!/方碑[^。]*(高|宽)[^。]*米/.test(part.detail), `${part.title} 给出了方碑尺寸`);
  }
});

test('往复：拆解、剖切、隔离、开关 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread；方碑大门随开关滑开、关闭后复位', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  probe.pose({ effect: 1 });
  assert.ok(Math.abs(probe.door.position.x - MONO.slide) < 1e-9);
  probe.pose({});
  assert.equal(probe.door.position.x, 0);
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.025) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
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
  const found = sweep(probe, new Vector3(-0.35, -0.3, -1).normalize(), [-2.2, 2.6, -2.6, 2.6]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

const straight = (x, y) => new Raycaster(new Vector3(x, y, 5), new Vector3(0, 0, -1));
function pickAt(probe, x, y) {
  probe.root.updateMatrixWorld(true);
  return probe.pick(straight(x, y));
}

test('拾取：剖切 50% 前后与画面一致——外壳拦截，剖开后命中隧洞里的灯、座位与过渡舱内门', () => {
  const probe = createProbe();
  const seatX = (SEAT.x[0] + SEAT.x[1]) / 2;
  probe.pose();
  assert.equal(pickAt(probe, seatX, TUNNEL.floor + 0.05), 3, '未剖切时座位被隧洞外壁挡住');
  assert.equal(pickAt(probe, 0.4, -0.5), 3, '未剖切时灯被隧洞外壁挡住');
  assert.equal(pickAt(probe, AIRLOCK.partition - 0.006, 0.12), 0, '未剖切时内门被方碑挡住');
  probe.pose({ slice: 0.5 });
  assert.equal(cutFor(0.5), 0);
  assert.equal(pickAt(probe, seatX, TUNNEL.floor + 0.05), 5);
  assert.equal(pickAt(probe, 0.4, -0.5), 4);
  assert.equal(pickAt(probe, AIRLOCK.partition - 0.006, 0.12), 2);
  assert.equal(pickAt(probe, 0.3, -0.7), 3, '剖开后命中隧洞后壁的刻字面');
});

test('拾取：剖切 100% 时剖面之前的一切都不拦截射线', () => {
  const probe = createProbe();
  probe.pose({ slice: 1 });
  const found = sweep(probe, new Vector3(0, 0, -1), [-1.6, 1.9, -0.9, 1.3], 0.05);
  assert.deepEqual([...found], [-1]);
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
