import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，说明比例压缩与推演，并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.effect.label, '核弹推进');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /压缩/);
  assert.match(text.about.credit, /死神永生/);
});

test('适配器：接口齐全，外部标注指向帆与舱，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 2]);
  const probe = createProbe();
  for (let i = 0; i < 6; i++) {
    const anchor = exhibit.anchors.part(i, probe.parts, { mode: 'cut', slice: 0.5 });
    assert.ok(anchor instanceof Vector3, `${i} 号缺少锚点`);
    assert.ok(anchor.z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切到锚点之后，编号隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 1 });
  for (let i = 0; i < 6; i++) assert.equal(exhibit.anchors.part(i, probe.parts), null, `${i} 号在 100% 剖切时应隐藏`);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(-0.35, -0.25, -1).normalize();
  const found = [];
  for (let x = -2.4; x <= 3.2; x += 0.08) {
    for (let y = -2; y <= 1.3; y += 0.08) {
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

test('核弹推进特效：网格不可拾取，开启后拾取结果与未开启特效网格时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 4, '应创建火球、辐射前沿、蒸发辉光与航线');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1, time: 2.2 }, { effect: 1, slice: 0.5, time: 0.3 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: state.time, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('核弹推进特效：开启时火球与辐射前沿出现，关闭时只留航线；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectMeshes(probe).filter(m => m.visible).length;
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(visible(), 1, '关闭时只显示航线虚线');
  update({ effect: 1 }, { solo: -1, time: 0.2 });
  assert.equal(visible(), 4);
  update({ effect: 1 }, { solo: 0, time: 0.2 });
  assert.equal(visible(), 0, '单件查看辐射帆时不显示特效网格');
  update({ effect: 1 }, { solo: 4, time: 0.2 });
  assert.equal(visible(), 3, '单件查看核弹时显示火球、前沿与航线');
});

test('核弹推进特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => effectMeshes(probe).flatMap(m => [
    m.visible ? 1 : 0, m.scale.x, ...Object.values(m.material.uniforms).map(u => typeof u.value === 'number' ? u.value : 0)
  ]);
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
