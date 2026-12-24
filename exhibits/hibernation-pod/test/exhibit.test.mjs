import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Points, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';
import { COLD, WARM, temperatureFor } from '../src/effects.mjs';

test('文案：页面字段齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.match(text.icon, /^data:image\/svg\+xml,/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /零下五十摄氏度/);
  assert.match(text.about.credit, /不冻液/);
  assert.equal(text.about.paragraphs.length, 2);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `effect.${key}`);
  assert.equal(text.effect.label, '进入冬眠');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const fact of text.facts) assert.ok(!/米|公里|\bm\b/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
  assert.ok(text.hint.whole && text.hint.inside && text.canvas.whole && text.canvas.inside);
});

test('适配器：接口齐全，外部标注指向舱盖与控制面板，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 4]);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时 6 个锚点都在剖面之后；剖得更深时被剖掉的锚点返回 null', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.8 });
  const hidden = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts) === null);
  assert.deepEqual(hidden, [0, 1, 2, 3, 5], "只剩最靠后的控制面板立柱");
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.4, -1).normalize();
  const found = [];
  for (let x = -2.4; x <= 2.4; x += 0.04) {
    for (let y = -1.4; y <= 1.4; y += 0.04) {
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

test('进入冬眠特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.equal(extra.length, 3, '应创建舱内雾气、屏幕读数与风扇叶片');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1 }, { effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: true });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('进入冬眠特效：温度从体温缓慢降到零下五十度，关闭后回温；减少动态效果时立即到位', () => {
  assert.equal(temperatureFor(0), WARM);
  assert.equal(temperatureFor(1), COLD);
  assert.equal(COLD, -50);
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const readout = probe.parts[4].children.find(c => c.userData.index === undefined);
  const temp = () => readout.material.uniforms.temp.value;
  update({ effect: 1 }, { time: 0 });
  assert.equal(update({ effect: 1 }, { time: 0.1 }), true, '降温途中应请求续帧');
  for (let t = 0.2; t < 3; t += 0.05) update({ effect: 1 }, { time: t });
  assert.ok(temp() < WARM - 5 && temp() > COLD + 5, `3 秒时应处于降温途中，实际 ${temp()}`);
  for (let t = 3; t < 10; t += 0.05) update({ effect: 1 }, { time: t });
  assert.ok(Math.abs(temp() - COLD) < 1e-6);
  assert.equal(probe.finishes.cold.value, 1);
  assert.equal(update({ effect: 1 }, { time: 10 }), false, '到达低温后不再强制续帧');
  for (let t = 10; t < 16; t += 0.05) update({ effect: 0 }, { time: t });
  assert.ok(Math.abs(temp() - WARM) < 1e-6);
  update({ effect: 1 }, { time: 16, steady: true });
  assert.equal(temp(), COLD);
  assert.equal(probe.finishes.frost.value, 1);
});

test('进入冬眠特效：雾气只在冬眠时出现，单件查看其他部件时隐藏；剖切时风扇隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const fog = probe.parts[1].children.find(c => c.userData.index === undefined);
  const fan = probe.parts[3].children.find(c => c.userData.index === undefined);
  update({ effect: 0 }, { steady: true });
  assert.ok(!fog.visible);
  update({ effect: 1 }, { steady: true });
  assert.ok(fog.visible && fan.visible);
  update({ effect: 1 }, { steady: true, solo: 3 });
  assert.ok(!fog.visible);
  probe.pose({ slice: 0.5 });
  update({ effect: 1 }, { steady: true });
  assert.ok(!fan.visible);
});

test('进入冬眠特效：冷光、冷凝、霜纹分阶段推进，霜晶粒子同步生长', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const frost = probe.parts[0].children.find(c => c.isPoints);
  assert.ok(frost && frost.geometry.attributes.position.count >= 200);
  assert.notEqual(frost.raycast, Points.prototype.raycast);
  update({ effect: 1 }, { time: 0 });
  for (let t = .05; t <= 1; t += .05) update({ effect: 1 }, { time: t });
  assert.ok(probe.finishes.stages.value.x > 0);
  assert.equal(probe.finishes.stages.value.y, 0);
  assert.equal(probe.finishes.stages.value.z, 0);
  for (let t = 1.05; t <= 3.; t += .05) update({ effect: 1 }, { time: t });
  assert.ok(probe.finishes.stages.value.y > 0 && probe.finishes.stages.value.z === 0);
  update({ effect: 1 }, { time: 4, steady: true });
  assert.deepEqual(probe.finishes.stages.value.toArray(), [1, 1, 1]);
  assert.ok(frost.visible && frost.material.uniforms.amount.value === 1);
  for (let t = 4.1; t <= 8; t += .05) update({ effect: 0 }, { time: t });
  assert.deepEqual(probe.finishes.stages.value.toArray(), [0, 0, 0]);
  assert.ok(!frost.visible);
});

test('进入冬眠特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh && !node.isPoints || node.userData.index !== undefined) return;
      values.push(node.rotation.y, node.visible);
      for (const [key, u] of Object.entries(node.material.uniforms)) if (typeof u.value === 'number') values.push(key, u.value);
    });
    values.push(probe.finishes.cold.value, probe.finishes.frost.value);
    return values;
  };
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
