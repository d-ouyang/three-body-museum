import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Points, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.effect.label, '雪地工程');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /黑暗森林/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
});

test('适配器：接口齐全，外部标注不超过 2 个，6 个编号锚点在 50% 剖切时仍可见', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  assert.equal(exhibit.sound.chime.length, 6);
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts) instanceof Vector3, `${i} 号锚点应可见`);
  probe.pose({ slice: 0.65 });
  assert.equal(exhibit.anchors.part(1, probe.parts), null, '深剖时弹体锚点应隐藏');
  assert.ok(exhibit.anchors.part(0, probe.parts) instanceof Vector3, '油膜后半球锚点仍在');
});

function effectMeshes(probe) {
  const list = [];
  probe.root.traverse(node => { if ((node.isMesh || node.isPoints) && node.userData.index === undefined) list.push(node); });
  return list;
}

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.25, -1).normalize();
  const found = [];
  for (let x = -3.2; x <= 3.4; x += 0.05) {
    for (let y = -2; y <= 2; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('雪地工程特效：尘埃与小太阳不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  assert.ok(effectMeshes(probe).some(node => node instanceof Points), '应创建尘埃粒子云');
  for (const node of effectMeshes(probe)) assert.notEqual(node.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }, { effect: 1 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('雪地工程特效：关闭时隐藏；开启时出现尘埃云与小太阳；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const dust = probe.parts[0].children.find(c => c.isPoints);
  const sun = probe.parts[2].children.find(c => c.userData.index === undefined);
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.ok(!dust.visible && !sun.visible);
  update({ effect: 1 }, { solo: -1, time: 0 });
  assert.ok(dust.visible && sun.visible);
  update({ effect: 1 }, { solo: 0, time: 0 });
  assert.ok(dust.visible && !sun.visible);
  update({ effect: 1 }, { solo: 4, time: 0 });
  assert.ok(!dust.visible && !sun.visible, '单件查看接收器时不显示特效');
});

test('雪地工程特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => effectMeshes(probe).filter(n => n.material.uniforms.clock)
    .flatMap(n => [n.position.x, n.scale.x, n.material.uniforms.clock.value, n.material.uniforms.strength.value]);
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: false });
  assert.notDeepEqual(capture(), a, '正常模式下尘埃随时间扩散');
});

test('雪地工程：开启时油膜随汽化变淡', () => {
  const probe = createProbe();
  const film = probe.parts[0].children[0].material;
  probe.pose({ effect: 0 });
  const full = film.uniforms.fade.value;
  probe.pose({ effect: 1 });
  assert.ok(film.uniforms.fade.value < full * 0.5);
  probe.pose({});
  assert.equal(film.uniforms.fade.value, 1);
});
