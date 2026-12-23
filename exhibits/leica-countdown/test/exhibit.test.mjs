import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import { assertFramed, assertRoundTrip } from '@three-body/shell/testing.mjs';
import exhibit from '../src/exhibit.mjs';
import { catalog, createProbe } from '../src/model.mjs';
import { extents, frame } from '../src/framing.mjs';

test('文案：区分原著设定与同人推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  assert.match(text.about.credit, /莱卡 M2/);
  assert.match(text.about.credit, /1200/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.equal(text.effect.label, '显影');
  assert.equal(text.effect.stateOff, '暗室待冲');
  assert.equal(text.effect.stateOn, '幽灵显影');
  assert.equal(catalog.length, 5);
  const validTags = new Set(['原著设定', '原著 / 推演', '同人推演']);
  for (const [i, item] of catalog.entries()) {
    assert.equal(item.digit, String(i + 1).padStart(2, '0'));
    assert.ok(validTags.has(item.tag), `${item.title} tag 非法: ${item.tag}`);
    assert.ok(item.detail.length > 20);
    assert.ok(item.note.length > 10);
  }
});

test('适配器：接口齐全，外部标注与 5 组锚点正确', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) {
    assert.ok(exhibit[key], key);
  }
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 3]);
  assert.equal(exhibit.sound.chime.length, 6);
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 5; i++) {
    const pt = exhibit.anchors.part(i, probe.parts);
    assert.ok(pt instanceof Vector3, `${i} 号锚点在 50% 剖切时应可见`);
  }
  probe.pose({ slice: 0.9 });
  const hidden = [0, 1, 2, 3, 4].filter(i => exhibit.anchors.part(i, probe.parts) === null);
  assert.ok(hidden.length >= 4, '深度剖切后大部分锚点应返回 null 自动隐藏');
});

test('取景：六种视口下整体、剖视、拆解与单件均完整入镜', () => {
  const states = [
    ['whole', -1],
    ['cut', -1],
    ['apart', -1],
    ...catalog.map((_, i) => ['apart', i])
  ];
  assertFramed(frame, extents, states);
});

test('往复：多次拆合、剖切、隔离后无位置漂移且可见性复原', () => {
  assertRoundTrip(createProbe);
});

test('拆解拾取：100% 拆解时全部 5 组部件均可被射线拾取', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const dir = new Vector3(0, -0.15, -1).normalize();
  const hitSet = new Set();
  for (let x = -2.2; x <= 2.2; x += 0.08) {
    for (let y = -0.6; y <= 1.1; y += 0.08) {
      ray.set(new Vector3(x, y, 0).addScaledVector(dir, -4), dir);
      const id = probe.pick(ray);
      if (id >= 0) hitSet.add(id);
    }
  }
  assert.deepEqual([...hitSet].sort((a, b) => a - b), [0, 1, 2, 3, 4]);
});

test('剖视拾取：剖切 50% 后前镜头不再拦截点击，命中内部可见部件', () => {
  const probe = createProbe();
  const ray = new Raycaster();
  const origin = new Vector3(-0.25, -0.03, 3);
  const dir = new Vector3(0, 0, -1);

  probe.pose({ slice: 0 });
  probe.root.updateMatrixWorld(true);
  ray.set(origin, dir);
  assert.equal(probe.pick(ray), 1, '未剖切时正对镜头中心应命中 02 旁轴镜头');

  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  ray.set(origin, dir);
  const after = probe.pick(ray);
  assert.notEqual(after, 1, '50% 剖切后前镜头已被裁切，不应再被命中');
  assert.ok(after === 2 || after === 0, `应命中内部快门或机身，实际命中 ${after}`);
});

test('显影特效：不可拾取、单件按部件显示、减少动态效果时静止', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(n => { if (n.isMesh && n.userData.index === undefined) extra.push(n); });
  assert.ok(extra.length >= 3, '应包含胶卷叠加层与两片动态快门帘');
  for (const m of extra) assert.notEqual(m.raycast, Mesh.prototype.raycast);

  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(extra.filter(m => m.visible).length, 0);

  update({ effect: 1 }, { solo: -1, time: 1.5, steady: false });
  assert.equal(extra.filter(m => m.visible).length, extra.length);

  update({ effect: 1 }, { solo: 4, time: 1.5, steady: false });
  assert.equal(extra.filter(m => m.visible).length, 0, '单件查看显影罐时不显示胶卷与快门特效');

  const snap = () => extra.map(m => [m.visible, m.position.x, m.material.opacity]);
  update({ effect: 1 }, { solo: -1, time: 1.0, steady: true });
  const a = snap();
  update({ effect: 1 }, { solo: -1, time: 9.7, steady: true });
  assert.deepEqual(snap(), a, '减少动态效果时特效状态不随时间变化');
});
