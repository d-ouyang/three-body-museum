import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';
import { sweep } from './sweep.mjs';

test('文案：页面字段齐全，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], `缺少 ${key}`);
  }
  assert.equal(text.name, '魔戒');
  assert.equal(text.facts.length, 4);
  assert.ok(text.facts.some(f => f.effect));
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `缺少 effect.${key}`);
  assert.equal(text.effect.label, '四维坍缩');
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /我是墓地/);
  assert.match(text.icon, /^data:image\/svg\+xml,/);
});

test('适配器：接口齐全，外部标注指向 01 与 03，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 2]);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：锚点被剖切掉后返回 null，由外壳隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, { slice: 0.5 }));
  assert.deepEqual(shown, [0, 1, 2, 3, 5], '剖切 50% 时生态球已被剖掉');
  probe.pose({ slice: 0.95 });
  assert.equal(exhibit.anchors.part(2, probe.parts, { slice: 0.95 }), null);
});

function effectMeshes(probe) {
  const list = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
  return list;
}

test('四维坍缩特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 3, '应创建主长线与边缘短线');
  for (const mesh of extra) assert.equal(mesh.raycast === Mesh.prototype.raycast, false, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }, { effect: 1 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe, undefined, undefined, 0.09), sweep(plain, undefined, undefined, 0.09));
  }
});

test('四维坍缩特效：开启时出现残线，关闭时隐藏；单件只在查看环箍时显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  update({ effect: 0 }, { solo: -1, time: 1 });
  assert.equal(effectMeshes(probe).filter(m => m.visible).length, 0);
  update({ effect: 1 }, { solo: -1, time: 1 });
  assert.ok(effectMeshes(probe).every(m => m.visible));
  update({ effect: 1 }, { solo: 0, time: 1 });
  assert.ok(effectMeshes(probe).every(m => m.visible));
  update({ effect: 1 }, { solo: 3, time: 1 });
  assert.equal(effectMeshes(probe).filter(m => m.visible).length, 0, '单件查看点阵窗时不显示特效');
});

test('四维坍缩特效：减少动态效果时画面静止，且不请求续帧', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => effectMeshes(probe).map(m => [m.material.uniforms.phase.value, m.material.uniforms.strength.value]);
  assert.equal(update({ effect: 1 }, { solo: -1, time: 1, steady: true }), false);
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: false });
  assert.notDeepEqual(capture(), a, '正常模式下长线随时间演化');
});
