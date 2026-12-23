import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], key);
  }
  assert.equal(text.name, '亚洲一号');
  assert.match(text.icon, /^data:image\/svg\+xml/);
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.effect.label, '人造太阳');
  assert.equal(text.facts.length, 4);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /死神永生/);
  assert.match(text.about.credit, /木星背面/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
});

test('适配器：接口齐全，外部标注指向舱壁与太空港，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 4]);
  for (let i = 0; i < 6; i++) {
    const point = exhibit.anchors.part(i);
    assert.ok(point instanceof Vector3, `${i} 号锚点缺失`);
    assert.ok(point.z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时全部可见；剖面越过中轴后太阳与正面锚点隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.8 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [1], '剖切 80% 时只剩后半圈城市的编号');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.35, -1).normalize();
  const found = [];
  for (let x = -3.2; x <= 3.4; x += 0.04) {
    for (let y = -1.2; y <= 1.5; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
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

test('人造太阳特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 5, '应创建三团日冕、云轴与推进尾焰');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    for (let t = 0.1; t < 7; t += 0.1) {
      plain.pose({ ...state, time: t });
      probe.pose({ ...state, time: t });
    }
    update(state, { solo: -1, time: 7, steady: false });
    assert.ok(effectMeshes(probe).some(m => m.visible));
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('人造太阳特效：开启时日冕与云轴出现，位置维持时尾焰点火；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const sun = probe.parts[2].children.filter(c => c.userData.index === undefined);
  const plume = probe.parts[5].children.find(c => c.userData.index === undefined);
  probe.pose({});
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.ok(effectMeshes(probe).every(m => !m.visible), '关闭时没有特效');
  for (let t = 0.1; t < 6.3; t += 0.1) probe.pose({ effect: 1, time: t });
  update({ effect: 1 }, { solo: -1, time: 6.3 });
  assert.ok(sun.every(m => m.visible) && plume.visible);
  update({ effect: 1 }, { solo: 1, time: 6.3 });
  assert.equal(effectMeshes(probe).filter(m => m.visible).length, 0, '单件查看城市时不显示特效');
  probe.pose({ effect: 1, slice: 0.8, time: 6.4 });
  update({ effect: 1, slice: 0.8 }, { solo: -1, time: 6.4 });
  assert.ok(sun.every(m => !m.visible), '剖面越过中轴后日冕与云轴随太阳隐去');
});

test('人造太阳特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => effectMeshes(probe).flatMap(m => [m.visible, m.material.uniforms.clock.value, m.material.uniforms.strength.value]);
  probe.pose({ effect: 1, time: 1, steady: true });
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
