import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, `缺少 ${key}`);
  }
  assert.equal(text.effect.label, '香皂入水');
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /曲率驱动/);
  assert.match(text.about.credit, /肥皂纸船|纸船再指向/);
  for (const fact of text.facts) assert.ok(!/米|厘米|公里/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注指向纸船与古董香皂，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [1, 3]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.3, -1).normalize();
  const found = [];
  for (let x = -2; x <= 2.2; x += 0.08) {
    for (let y = -0.4; y <= 0.8; y += 0.08) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('香皂入水特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 4, '应创建涟漪与航迹');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: true });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('香皂入水特效：开启时出现涟漪；单件查看时不显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => {
    let n = 0;
    probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined && node.visible) n++; });
    return n;
  };
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0, steady: true });
  assert.equal(visible(), 0);
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0, steady: true });
  assert.ok(visible() >= 4);
  update({ effect: 1, spread: 0 }, { solo: 1, time: 0, steady: true });
  assert.equal(visible(), 0);
});
