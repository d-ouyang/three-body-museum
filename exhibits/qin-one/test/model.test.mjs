import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('模块目录：6 组模块，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '金字塔观礼台', '显示阵列', 'CPU 核心区', '系统总线与主板', '内存阵列', '外存“硬盘”'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('模块目录：不编造原著没有的尺寸数字', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|公里|千米|m\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('模型：每组模块一个部件组，人群为实例化网格且不可拾取', () => {
  const probe = createProbe();
  assert.equal(probe.parts.length, 6);
  let soldiers = 0;
  probe.root.traverse(node => {
    if (!node.isInstancedMesh) return;
    soldiers += node.count;
    assert.equal(node.userData.index, undefined);
    assert.ok(node.geometry.getAttribute('crowd'), '人群缺少实例属性');
  });
  assert.ok(soldiers > 3000, `人群实例太少：${soldiers}`);
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，总线与主板保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[3].position.length(), 0);
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[2].position.y - catalog[2].travel[1] / 2) < 1e-9);
});

function sweep(probe, direction, step = 0.025) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const side = new Vector3(1, 0, 0);
  const up = new Vector3().crossVectors(direction, side).normalize();
  for (let a = -1.5; a <= 1.5; a += step) {
    for (let b = -2.4; b <= 2.4; b += step) {
      const origin = new Vector3().addScaledVector(side, a).addScaledVector(up, b).addScaledVector(direction, -8);
      ray.set(origin, direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组模块都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.3, -0.75, -0.6).normalize());
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：未剖切时俯视 CPU 区命中 03；剖切 50% 后右半边被切掉不可拾取', () => {
  const probe = createProbe();
  const down = new Vector3(0, -1, 0);
  const at = x => new Raycaster(new Vector3(x, 3, -0.45), down);
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(at(0.3)), 2);
  assert.equal(probe.pick(at(-0.3)), 2);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(at(0.3)), -1, '切掉的一侧不应再被拾取');
  assert.equal(probe.pick(at(-0.3)), 2, '保留的一侧仍是 CPU');
});

test('拾取：剖切 50% 后从切口一侧水平望入金字塔，射线穿过剖面落在大殿与塔身上', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(4, 0.06, -1.62), new Vector3(-1, 0, 0));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const first = ray.intersectObjects(probe.parts, true).find(h => h.object.userData.index !== undefined);
  assert.ok(first.point.x > 0, '未剖切时最先命中的是右半边塔身');
  assert.equal(probe.pick(ray), 0);
  const hit = ray.intersectObjects(probe.parts, true).find(h => h.object.userData.index !== undefined && h.point.x <= 1e-5);
  assert.ok(hit && hit.point.x < 0 && hit.point.x >= -0.15, '剖切后的有效命中应落在剖面后方的大殿之内');
});

test('拾取：剖切 80% 后只剩左侧内存与主板等，CPU 全部被切掉', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.8 });
  const found = sweep(probe, new Vector3(0.6, -0.7, -0.4).normalize());
  assert.ok(!found.has(2), 'CPU 应被完全剖掉');
  assert.ok(found.has(3) && found.has(4) && found.has(5));
});

test('单件隔离：其余模块缩小并最终隐藏，被选模块保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.equal(probe.parts[2].position.length(), 0);
  probe.pose({ isolated: 2, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
