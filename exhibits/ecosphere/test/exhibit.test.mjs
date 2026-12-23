import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面文案齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord', 'dossier']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, `缺少 ${key}`);
  }
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `缺少 effect.${key}`);
  assert.equal(text.effect.label, '漂流');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /647/);
  assert.match(text.about.credit, /魔戒/, '应说明另一只送给“魔戒”的生态球');
});

test('适配器：接口齐全，外部标注指向小太阳与漂流瓶，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [1, 5]);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) {
    const anchor = exhibit.anchors.part(i);
    assert.ok(anchor instanceof Vector3);
    assert.ok(anchor.z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时 6 个编号都在；剖得更深时被剖掉的编号隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts, { slice: 0.5 }), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.9 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, { slice: 0.9 }));
  assert.ok(shown.length < 6, '剖切 90% 时应有编号随部件一起隐藏');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.3, -1).normalize();
  const found = [];
  for (let x = -1.4; x <= 2.6; x += 0.08) {
    for (let y = -2; y <= 2.4; y += 0.08) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

const effectMeshes = probe => {
  const list = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined && !probe.caps.includes(node)) list.push(node); });
  return list;
};

test('漂流特效：特效网格不可拾取，开启后拾取结果与未开启时一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 2, '应创建日冕与光束');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1, time: 2 }, { effect: 1, slice: 0.5, time: 5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, mode: state.spread ? 'apart' : 'cut', time: state.time, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('漂流特效：开启时出现光束；单件查看其他部件时不显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectMeshes(probe).filter(m => m.visible).length;
  update({ effect: 0 }, { solo: -1, mode: 'whole' });
  assert.equal(visible(), 1, '关闭时只保留小太阳的柔光');
  update({ effect: 1 }, { solo: -1, mode: 'whole' });
  assert.equal(visible(), 2);
  update({ effect: 1 }, { solo: 4, mode: 'whole' });
  assert.equal(visible(), 0, '单件查看陆地时不显示特效');
});

test('漂流特效：减少动态效果时着色器时钟停在 0', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, time: 12, steady: true });
  assert.equal(probe.optics.clock.value, 0);
  probe.pose({ effect: 1, time: 12, steady: false });
  assert.equal(probe.optics.clock.value, 12);
});
