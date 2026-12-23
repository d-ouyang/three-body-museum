import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，声明原著依据、同人推演与非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.effect.label, '进入游戏');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /全视角显示头盔/);
  assert.match(text.about.credit, /感应服/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  for (const fact of text.facts) assert.ok(!/\d/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出数字');
});

test('适配器：接口齐全，外部标注指向 01 与 02，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 1]);
  const probe = createProbe();
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts, { mode: 'whole' }) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时 6 个锚点都在保留一侧，剖得更深时被切掉的锚点隐藏或改指主机', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts, { mode: 'cut', slice: 0.5 }), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.8 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, { mode: 'cut', slice: 0.8 }));
  assert.deepEqual(shown, [5], '剖切 80% 时只剩主机');
  assert.ok(exhibit.anchors.part(5, probe.parts, { mode: 'cut', slice: 0.8 }).x > 0.5, '人台剖面被切掉后，06 号改指主机');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(-0.3, -0.2, -1).normalize();
  const found = [];
  for (let x = -1.6; x <= 1.8; x += 0.04) {
    for (let y = -1.2; y <= 1.5; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('进入游戏特效：风扇网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 1, '应创建背包风扇');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }, { effect: 1 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('进入游戏特效：感应点阵从开启那一刻起计时，风扇随开关转动', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const fan = probe.parts[2].children.find(c => c.userData.index === undefined);
  const since = probe.finishes.since;
  update({ effect: 0 }, { time: 1 });
  assert.equal(since.value, 0);
  update({ effect: 0.4 }, { time: 2 });
  assert.equal(since.value, 0);
  update({ effect: 1 }, { time: 2.05 });
  update({ effect: 1 }, { time: 2.1 });
  assert.ok(Math.abs(since.value - 0.1) < 1e-9);
  assert.notEqual(fan.rotation.z, 0);
  const turned = fan.rotation.z;
  update({ effect: 0 }, { time: 2.15 });
  update({ effect: 0 }, { time: 2.2 });
  assert.equal(fan.rotation.z, turned, '关闭后风扇停转');
  assert.equal(since.value, 0);
});

test('进入游戏特效：减少动态效果时画面静止，点阵一次全亮', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const fan = probe.parts[2].children.find(c => c.userData.index === undefined);
  update({ effect: 1 }, { time: 1, steady: true });
  const a = [fan.rotation.z, probe.finishes.since.value];
  update({ effect: 1 }, { time: 7.3, steady: true });
  assert.deepEqual([fan.rotation.z, probe.finishes.since.value], a);
  assert.ok(probe.finishes.since.value > 10);
});
