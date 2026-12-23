import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { assertFramed, assertRoundTrip } from '@three-body/shell/testing.mjs';
import { renderPage } from '@three-body/shell/page.mjs';
import exhibit from '../src/exhibit.mjs';

test('适配器：拆合、剖切、隔离、切换力场往复 4 次无漂移', () => {
  assertRoundTrip(exhibit.createProbe);
});

// The droplet is framed by its silhouette, not by boxes: the corners of its
// bounding box lie outside the surface of revolution. Surface samples as point boxes.
test('适配器取景：六种视口 × 整体 / 剖视 / 拆解 / 单件，模型表面都落在可视区域内', () => {
  const probe = exhibit.createProbe();
  const cache = new Map();
  function extents(mode, solo) {
    const key = `${mode}/${solo}`;
    if (cache.has(key)) return cache.get(key);
    probe.pose({ spread: mode === 'apart' && solo < 0 ? 1 : 0, slice: mode === 'cut' && solo < 0 ? 0.5 : 0,
      isolated: solo, isolation: solo >= 0 ? 1 : 0 });
    probe.root.updateMatrixWorld(true);
    const boxes = [];
    probe.root.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const attr = mesh.geometry.attributes.position;
      for (let i = 0; i < attr.count; i += 7) {
        const p = new Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrixWorld);
        boxes.push(new Box3(p, p));
      }
    });
    cache.set(key, boxes);
    return boxes;
  }
  assertFramed(exhibit.frame, extents, [['whole', -1], ['cut', -1], ['apart', -1], ['whole', 1], ['apart', 3], ['whole', 5]]);
});

test('适配器取景：单件查看以部件轴向位置为旋转中心', () => {
  const area = { left: 0, right: 1200, top: 0, bottom: 800 };
  assert.ok(exhibit.frame(area, 'whole', false).pivot.equals(new Vector3()));
  for (const solo of [1, 3, 5]) {
    const { pivot } = exhibit.frame(area, 'apart', false, solo);
    assert.ok(pivot.equals(new Vector3(exhibit.catalog[solo].x, 0, 0)));
  }
});

test('力场开关：effect 表示力场中断，外壳与内件的 power 随之归零', () => {
  const probe = exhibit.createProbe();
  const power = () => probe.parts[0].children[0].material.uniforms.power.value;
  probe.pose({});
  assert.equal(power(), 1);
  probe.pose({ effect: 1 });
  assert.equal(power(), 0);
  probe.pose({ effect: 0.25 });
  assert.equal(power(), 0.75);
});

test('页面文案：逐字保留原档案、开关与说明', () => {
  const page = renderPage(exhibit.text);
  for (const words of ['<title>水滴 · 四维观测台｜三体档案</title>', 'aria-label="探测器档案"', '<h1>水滴</h1>', 'DROPLET',
    '表面温度</dt><dd>0 <span>K</span></dd>', '光反射率', '点击水滴拆解', '强互作用力场',
    'data-tip="关闭力场，观察失效的水滴"', '内部形态为同人推演', '部件目录', '不是原著工程图。',
    '<img id="sky" alt="" src="SKY_PLATE" draggable="false">', '<symbol id="i-force"']) {
    assert.ok(page.includes(words), `页面缺少：${words}`);
  }
  assert.deepEqual(exhibit.catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.equal(exhibit.anchors.exterior[0].labelOn, '普通金属表面');
});
