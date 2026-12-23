import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：适配器文案字段完整，声明非官方同人作品并区分原著与推演', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'dossier', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.effect.label, '二维展开');
  assert.equal(text.effect.defaultOn, true);
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /刘慈欣/);
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const fact of text.facts) assert.ok(!/米|公里|\bm\b/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注最多两个，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) {
    const anchor = exhibit.anchors.part(i);
    assert.ok(anchor instanceof Vector3);
    assert.ok(anchor.z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：镜膜收拢时隐藏 02、03；锚点被剖掉后隐藏', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ effect: 0 });
  assert.equal(exhibit.anchors.part(1, probe.parts), null);
  assert.equal(exhibit.anchors.part(2, probe.parts), null);
  assert.ok(exhibit.anchors.part(0, probe.parts));
  probe.pose({ effect: 1, slice: 0.9 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [5], '剖切 90% 时只剩加速器拱门');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.35, -0.45, -1).normalize();
  const found = [];
  for (let x = -2; x <= 2; x += 0.06) {
    for (let y = -1.2; y <= 2; y += 0.06) {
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

test('二维展开特效：网格不可拾取，开启后拾取结果与未开启特效时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 4, '应创建镜膜边缘辉光、蚀刻光束与加速器束流');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 0 }, { effect: 1, spread: 1 }, { effect: 1, slice: 0.5, spread: 0 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('二维展开特效：开启时出现辉光与光束，关闭时全部熄灭；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectMeshes(probe).filter(m => m.visible && m.parent.visible).length;
  probe.pose({ effect: 1 });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(visible() >= 4);
  probe.pose({ effect: 0 });
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.equal(visible(), 0);
  probe.pose({ effect: 1, isolated: 4, isolation: 1 });
  update({ effect: 1, spread: 0 }, { solo: 4, time: 0 });
  assert.equal(visible(), 0, '单件查看镜面几何体时不显示特效');
});

test('二维展开特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.updateMatrixWorld(true);
    probe.root.traverse(node => {
      if (!node.isMesh) return;
      values.push(...node.matrixWorld.elements, node.material.uniforms.clock.value);
      if (node.material.uniforms.strength) values.push(node.material.uniforms.strength.value);
    });
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});

test('二维展开特效：镜膜收拢过程中请求外壳继续绘制', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  probe.pose({ effect: 1, time: 1 });
  probe.pose({ effect: 0, time: 1.05 });
  assert.equal(update({ effect: 0, spread: 0 }, { solo: -1, time: 1.05 }), true);
  probe.pose({ effect: 0 });
  assert.equal(update({ effect: 0, spread: 0 }, { solo: -1, time: 2 }), false);
});
