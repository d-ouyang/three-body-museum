import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.match(text.icon, /^data:image\/svg\+xml,/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /拉格朗日点/);
  assert.match(text.about.credit, /全透明/);
  assert.equal(text.about.paragraphs.length, 2);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `effect.${key}`);
  assert.equal(text.effect.label, '通话');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.ok(text.hint.whole && text.hint.inside && text.canvas.whole && text.canvas.inside);
});

test('适配器：接口齐全，外部标注指向舷窗与智子球，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [1, 2]);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时 6 个锚点都在剖面之后；剖得更深时被剖掉的锚点返回 null', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.92 });
  const hidden = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts) === null);
  assert.ok(hidden.length >= 1, '深剖后应有锚点被隐藏');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.2, -0.3, -1).normalize();
  const found = [];
  for (let x = -1.4; x <= 2.1; x += 0.05) {
    for (let y = -0.9; y <= 1.0; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

const effectMeshes = probe => {
  const list = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
  return list;
};

test('通话特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.equal(extra.length, 1, '应创建智子表面影像层');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1 }, { effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: true });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('通话特效：开启后逐渐接通，关闭后回到镜面；减少动态效果时立即到位', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const screen = probe.parts[2].children.find(c => c.userData.index === undefined);
  update({ effect: 1 }, { time: 0 });
  assert.equal(update({ effect: 1 }, { time: 0.1 }), true, '接通途中应请求续帧');
  for (let t = 0.2; t < 2; t += 0.05) update({ effect: 1 }, { time: t });
  assert.ok(probe.finishes.link.value > 0.2 && probe.finishes.link.value < 0.95, `2 秒时应处于接通途中，实际 ${probe.finishes.link.value}`);
  for (let t = 2; t < 8; t += 0.05) update({ effect: 1 }, { time: t });
  assert.ok(Math.abs(probe.finishes.link.value - 1) < 1e-6);
  assert.ok(screen.visible);
  assert.equal(update({ effect: 1 }, { time: 8, steady: true }), false);
  for (let t = 8; t < 12; t += 0.05) update({ effect: 0 }, { time: t });
  assert.ok(Math.abs(probe.finishes.link.value) < 1e-6);
  update({ effect: 1 }, { time: 12, steady: true });
  assert.equal(probe.finishes.link.value, 1);
  assert.ok(screen.visible);
});

test('通话特效：影像层只在通话时出现，单件查看其他部件时隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const screen = probe.parts[2].children.find(c => c.userData.index === undefined);
  update({ effect: 0 }, { steady: true });
  assert.ok(!screen.visible);
  update({ effect: 1 }, { steady: true });
  assert.ok(screen.visible);
  update({ effect: 1 }, { steady: true, solo: 0 });
  assert.ok(!screen.visible);
});

test('通话特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh || node.userData.index !== undefined) return;
      values.push(node.visible);
      for (const [key, u] of Object.entries(node.material.uniforms)) if (typeof u.value === 'number') values.push(key, u.value);
    });
    values.push(probe.finishes.link.value, probe.finishes.warn.value);
    return values;
  };
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
