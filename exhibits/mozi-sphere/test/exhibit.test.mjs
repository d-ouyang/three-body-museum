import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：标题、开关与观测说明齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.equal(text.facts.length, 4);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.effect.label, '点燃太阳');
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /墨子/);
  assert.match(text.about.credit, /冷光/);
  assert.ok(!/火焰.*太阳|太阳.*火焰/.test(text.effect.notifyOn), '原著光源是冷光而非火焰');
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
});

test('适配器：接口齐全，外部标注指向 01 与 04，锚点覆盖 6 组部件且在 50% 剖切后可见', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 3]);
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) {
    const p = exhibit.anchors.part(i, probe.parts);
    assert.ok(p instanceof Vector3, `${i} 号锚点缺失`);
    assert.ok(p.z <= 0.02, `${i} 号锚点应位于剖切 50% 后保留的一侧`);
  }
  probe.pose({ slice: 0.95 });
  const hidden = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts) === null);
  assert.ok(hidden.length >= 4, '深度剖切后被剖掉的锚点应隐藏');
  assert.equal(exhibit.sound.chime.length, 6);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.3, -1).normalize();
  const found = [];
  for (let x = -3.4; x <= 2.2; x += 0.06) {
    for (let y = -3; y <= 1.8; y += 0.06) {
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

test('点燃太阳：特效网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 8, '应创建辉光、夹层光、星孔光束、太阳光锥、光源辉光与火焰');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }, { effect: 1 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('点燃太阳：熄灭时只有坑底火盆，点燃后光效出现；单件只显示所属部件的光效', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const shown = () => effectMeshes(probe).filter(m => m.visible);
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(shown().length, 2, '熄灭时只剩两只火盆的火焰');
  update({ effect: 1 }, { solo: -1, time: 0 });
  assert.equal(shown().length, effectMeshes(probe).length);
  update({ effect: 1 }, { solo: 4, time: 0 });
  assert.equal(shown().length, 0, '单件查看记录员时不显示光效');
  update({ effect: 1 }, { solo: 1, time: 0 });
  assert.ok(shown().length >= 4, '单件查看内壳时显示夹层光、星孔光束与太阳光锥');
});

test('点燃太阳：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh) return;
      values.push(...node.matrix.elements);
      if (node.userData.index === undefined) values.push(node.material.uniforms.clock.value, node.material.uniforms.strength.value);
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
