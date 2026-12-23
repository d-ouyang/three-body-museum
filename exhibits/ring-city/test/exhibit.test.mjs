import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：区分星环城与星环号，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], key);
  }
  assert.equal(text.name, '星环城');
  assert.equal(text.english, 'HALO CITY');
  assert.match(text.icon, /^data:image\/svg\+xml/);
  assert.equal(text.effect.label, '封锁');
  assert.equal(text.effect.stateOn, '舰队合围');
  assert.equal(text.facts.length, 4);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /死神永生/);
  assert.match(text.about.credit, /星环号/);
  assert.match(text.about.credit, /曲率驱动实验平台/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
});

test('适配器：接口齐全，外部标注指向城市环与加速器，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 3]);
  for (let i = 0; i < 6; i++) {
    const point = exhibit.anchors.part(i);
    assert.ok(point instanceof Vector3, `${i} 号锚点缺失`);
    assert.ok(point.z <= 0.05, `${i} 号锚点应位于剖切 50% 附近仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时全部可见', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.35, -1).normalize();
  const found = [];
  for (let x = -3.2; x <= 2.0; x += 0.08) {
    for (let y = -1.8; y <= 1.8; y += 0.08) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('封锁特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 8, '应创建封锁光点与合围环');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('封锁特效：开启时出现光点，关闭时隐藏；减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const effectMeshes = () => {
    const list = [];
    probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
    return list;
  };
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.equal(effectMeshes().filter(m => m.visible).length, 0);
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(effectMeshes().filter(m => m.visible).length >= 8);
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh || node.userData.index !== undefined) return;
      values.push(node.position.x, node.position.y, node.material.uniforms.clock.value, node.material.uniforms.strength.value);
    });
    return values;
  };
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1, spread: 0 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
