import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：区分原著与推演，标注非官方同人作品，口径来自原著', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, `缺少 ${key}`);
  }
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /二十一米/);
  assert.match(text.about.credit, /刷子/);
  assert.equal(text.effect.label, '观测舰队');
  assert.equal(text.facts.length, 4);
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
});

test('文案：原文引用保持简短', () => {
  const all = [exhibit.text.about.credit, ...exhibit.text.about.paragraphs, ...exhibit.catalog.flatMap(p => [p.detail, p.note])].join('');
  for (const quote of all.match(/“[^”]*”/g) ?? []) assert.ok(quote.length <= 20, `引文过长：${quote}`);
});

test('适配器：接口齐全，外部标注指向镜筒与成像屏，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [1, 5]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, null, {}) instanceof Vector3, `${i} 号锚点缺失`);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：锚点被剖切掉后返回 null', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts, { slice: 0.5 }) instanceof Vector3, `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 1 });
  for (let i = 0; i < 6; i++) assert.equal(exhibit.anchors.part(i, probe.parts, { slice: 1 }), null);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.35, -0.28, -1).normalize();
  const found = [];
  for (let x = -1.6; x <= 1.8; x += 0.06) {
    for (let y = -1.1; y <= 1.1; y += 0.06) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('观测特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 2, '应创建瞄准光束与口沿辉光');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('观测特效：开启时出现光束；关闭或单件查看成像屏时隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extras = () => {
    const list = [];
    probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
    return list;
  };
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(extras().filter(m => m.visible).length, 0);
  update({ effect: 1 }, { solo: -1, time: 0 });
  assert.ok(extras().filter(m => m.visible).length >= 2);
  update({ effect: 1 }, { solo: 5, time: 0 });
  assert.equal(extras().filter(m => m.visible).length, 0);
});

test('观测特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh || node.userData.index !== undefined) return;
      values.push(node.position.x, node.material.uniforms.clock.value, node.material.uniforms.strength.value);
    });
    return values;
  };
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
