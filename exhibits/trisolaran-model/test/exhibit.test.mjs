import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面文案齐全，区分原著与推演，并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'dossier', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, `缺少 ${key}`);
  }
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) {
    assert.ok(text.effect[key], `缺少 effect.${key}`);
  }
  assert.equal(text.effect.label, '三体运动');
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /磁悬浮/);
  assert.match(text.about.credit, /弹簧秤/);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const fact of text.facts) assert.ok(!/\d/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出原著没有的数字');
});

test('适配器：接口齐全，外部标注最多 2 个，编号锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时全部可见；剖到 80% 后被切掉的锚点返回 null，只剩后方立柱', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts, { slice: 0.5 }), `${i} 号在 50% 剖切时应可见`);
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, { slice: 0.8 }));
  assert.deepEqual(shown, [3]);
});

test('编号标注：银球锚点跟随球的当前位置', () => {
  const probe = createProbe();
  probe.pose({ effect: 1, steady: true });
  const anchor = exhibit.anchors.part(5, probe.parts, {});
  assert.ok(anchor.distanceTo(probe.balls[2].position) < 1e-12);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.2, -1).normalize();
  const found = [];
  for (let x = -0.8; x <= 0.8; x += 0.03) {
    for (let y = -0.1; y <= 1.9; y += 0.03) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('三体运动特效：轨迹网格不可拾取，开启后拾取结果与没有特效的探针完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.equal(extra.length, 3, '每颗球一条轨迹');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  const state = { effect: 1, steady: true };
  plain.pose(state);
  probe.pose(state);
  update(state, { solo: -1, steady: true });
  assert.ok(extra.every(mesh => mesh.visible));
  assert.deepEqual(sweep(probe), sweep(plain));
});

test('三体运动特效：关闭、剖视、单件查看时不显示轨迹；减少动态效果时轨迹静止', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const trails = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) trails.push(node); });
  probe.pose({ effect: 0 });
  update({ effect: 0 }, { solo: -1 });
  assert.ok(trails.every(mesh => !mesh.visible));
  probe.pose({ effect: 1, slice: 0.5, steady: true });
  update({ effect: 1, slice: 0.5 }, { solo: -1 });
  assert.ok(trails.every(mesh => !mesh.visible));
  probe.pose({ effect: 1, steady: true });
  update({ effect: 1 }, { solo: 4, steady: true });
  assert.ok(trails.every(mesh => !mesh.visible));

  const capture = () => trails.flatMap(mesh => [...mesh.geometry.getAttribute('position').array.slice(0, 30), mesh.material.uniforms.strength.value]);
  probe.pose({ effect: 1, steady: true, time: 1 });
  update({ effect: 1 }, { solo: -1, steady: true, time: 1 });
  const a = capture();
  probe.pose({ effect: 1, steady: true, time: 6.2 });
  update({ effect: 1 }, { solo: -1, steady: true, time: 6.2 });
  assert.deepEqual(capture(), a);
});
