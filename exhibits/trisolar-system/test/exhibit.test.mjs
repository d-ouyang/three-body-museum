import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Points, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：标注原著与推演、声明非官方同人作品、开关文字完整', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], `缺少 ${key}`);
  }
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /半人马座/);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.equal(text.effect.label, '三日凌空');
  assert.equal(text.effect.stateOff, '恒纪元');
  assert.equal(text.effect.stateOn, '三日凌空');
  for (const key of ['tipOff', 'tipOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `缺少 effect.${key}`);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const fact of text.facts) assert.ok(!/米|公里|天文单位/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注不超过 2 个，6 组部件都有编号锚点', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  const probe = createProbe();
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts) instanceof Vector3, `${i} 号缺少锚点`);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时主要部件仍有编号，被剖掉的锚点返回 null', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, { slice: 0.5 }));
  for (const i of [0, 1, 2, 3, 4]) assert.ok(shown.includes(i), `${i} 号在 50% 剖切时应可见`);
  assert.ok(!shown.includes(5), '舰队位于剖面前方，应被隐藏');
  probe.pose({ slice: 1 });
  for (let i = 0; i < 6; i++) {
    const point = exhibit.anchors.part(i, probe.parts, { slice: 1 });
    assert.ok(point === null || point.z <= probe.parts[i].userData.cut + 1e-6);
  }
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.35, -1).normalize();
  const found = [];
  for (let x = -1.8; x <= 1.8; x += 0.04) {
    for (let y = -1.8; y <= 1.8; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('三日凌空特效：特效网格不可拾取，开启后拾取结果与未挂特效时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.parts[1].traverse(node => { if ((node.isMesh || node.isPoints) && node.userData.index === undefined && !node.material.uniforms?.mode) extra.push(node); });
  assert.ok(extra.length >= 3, '应创建大气辉光、剥离尾迹与粒子流');
  for (const node of extra) {
    const original = node.isPoints ? Points.prototype.raycast : Mesh.prototype.raycast;
    assert.notEqual(node.raycast, original, '特效网格必须不可拾取');
  }
  for (const state of [{ effect: 1, spread: 1, time: 2 }, { effect: 1, slice: 0.5, time: 3 }, { effect: 1, time: 4 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: state.time, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('三日凌空特效：恒纪元只有淡蓝大气；开启后尾迹与粒子出现；单件查看其他部件时隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => {
    const list = [];
    probe.parts[1].traverse(node => {
      if ((node.isMesh || node.isPoints) && node.userData.index === undefined && !node.material.uniforms?.mode && node.visible) list.push(node);
    });
    return list;
  };
  probe.pose({});
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(visible().length, 1);
  probe.pose({ effect: 1 });
  update({ effect: 1 }, { solo: -1, time: 0 });
  assert.ok(visible().length >= 3);
  update({ effect: 1 }, { solo: 4, time: 0 });
  assert.equal(visible().length, 0);
});

test('三日凌空特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!(node.isMesh || node.isPoints)) return;
      values.push(...node.position.toArray(), ...node.quaternion.toArray());
      const u = node.material.uniforms ?? {};
      for (const key of ['clock', 'strip', 'level']) if (u[key]) values.push(u[key].value);
      if (u.away) values.push(...u.away.value.toArray());
    });
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
