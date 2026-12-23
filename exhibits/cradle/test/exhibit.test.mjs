import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';
import { COUNTDOWN, countdownFor } from '../src/effects.mjs';

const effectMeshes = probe => {
  const list = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
  return list;
};

test('文案：页面字段齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.match(text.icon, /^data:image\/svg\+xml,/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /雷迪亚兹/);
  assert.match(text.about.credit, /罗辑/);
  assert.match(text.about.credit, /恒星型氢弹/);
  assert.equal(text.about.paragraphs.length, 2);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `effect.${key}`);
  assert.equal(text.effect.label, '心跳停止');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const fact of text.facts) assert.ok(!/米|公里|\bm\b/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
  assert.ok(text.hint.whole && text.hint.inside && text.canvas.whole && text.canvas.inside);
});

test('适配器：接口齐全，外部标注指向 01 与 02，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 1]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时腕表锚点仍可见；剖得更深时靠前锚点移出画面', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  assert.ok(exhibit.anchors.part(0, probe.parts).length() < 5, '50% 时腕表锚点应可见');
  probe.pose({ slice: 0.92 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts).length() < 5);
  assert.ok(shown.length < 6, '深剖后应有锚点被隐藏');
  probe.pose({});
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts).length() < 5);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.28, -1).normalize();
  const found = [];
  for (let x = -1.8; x <= 1.8; x += 0.06) {
    for (let y = -0.5; y <= 1.3; y += 0.06) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('心跳停止特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 6, '应创建心电、倒计时、链路与弹体光点');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: true });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('心跳停止特效：开启后倒计时出现；减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  update({ effect: 0 }, { solo: -1, time: 0, steady: true });
  const count = probe.parts[1].children.find(c => c.userData.index === undefined && c.geometry?.type === 'PlaneGeometry' && c.position);
  assert.equal(countdownFor(0), COUNTDOWN);
  assert.equal(countdownFor(1), 0);
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const visibleCount = () => effectMeshes(probe).filter(m => m.visible).length;
  const a = visibleCount();
  const capture = () => effectMeshes(probe).map(m => [m.visible, m.material.uniforms.halt.value, m.material.uniforms.clock.value]);
  const snap = capture();
  update({ effect: 1 }, { solo: -1, time: 8.2, steady: true });
  assert.deepEqual(capture(), snap);
  assert.ok(a >= 6);
  assert.ok(count);
});

test('心跳停止特效：单件查看非体征台时隐藏心电与倒计时', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  update({ effect: 1 }, { solo: 4, time: 0, steady: true });
  const onVitals = probe.parts[1].children.filter(c => c.userData.index === undefined);
  assert.ok(onVitals.every(m => !m.visible));
});
