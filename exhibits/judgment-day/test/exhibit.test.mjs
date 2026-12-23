import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { catalog } from '../src/catalog.mjs';
import { PILLAR, filamentHeights } from '../src/layout.mjs';

test('适配器：目录、文案、锚点与回车默认部件齐全', () => {
  assert.equal(exhibit.catalog, catalog);
  assert.equal(exhibit.enterPart, 3);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id).sort(), [0, 2]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i).isVector3);
  for (const anchor of [1, 2, 3, 4, 5].map(i => exhibit.anchors.part(i))) {
    assert.ok(anchor.z <= 0, '编号锚点应落在 50% 剖切后仍可见的一侧');
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('飞刃阵列：只在开关开启时出现，单件查看时仅 01 显示，且不参与拾取', () => {
  const probe = exhibit.createProbe();
  const update = exhibit.effects(probe, new Scene());
  const strings = probe.root.children.find(child => !probe.parts.includes(child));
  assert.ok(strings, '缺少细丝阵列');
  update({ effect: 0 }, { solo: -1, time: 0, steady: true });
  assert.equal(strings.visible, false);
  update({ effect: 1 }, { solo: -1, time: 0, steady: true });
  assert.equal(strings.visible, true);
  update({ effect: 1 }, { solo: 2, time: 0, steady: true });
  assert.equal(strings.visible, false);
  update({ effect: 1 }, { solo: 0, time: 0, steady: true });
  assert.equal(strings.visible, true);

  probe.pose({ effect: 1, steady: true });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(PILLAR.x + 1, filamentHeights[6], 0.3), new Vector3(-1, 0, 0));
  assert.ok(ray.intersectObject(strings).length > 0, '射线应穿过细丝');
  assert.equal(probe.pick(ray), -1, '细丝不应被拾取');
});
