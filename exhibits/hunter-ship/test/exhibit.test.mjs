import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：交代四面体、光墓与非官方同人作品', () => {
  const { text } = exhibit;
  assert.match(text.about.credit, /四面体/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /DX3906|黑域|光墓/);
  assert.equal(text.effect.label, '光墓');
  assert.equal(text.effect.stateOff, '正常光速');
  assert.equal(text.effect.stateOn, '低光速黑域');
  for (const fact of text.facts) assert.ok(!/米|公里|\bm\b/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注指向 01 与 05，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 4]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i).z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：锚点被剖切掉后隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) {
    const anchor = exhibit.anchors.part(i, probe.parts);
    assert.ok(anchor && anchor.length() < 5, `${i} 号在 50% 剖切时应可见`);
  }
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.4, -0.3, -1).normalize();
  const found = [];
  for (let x = -2.2; x <= 2.2; x += 0.06) {
    for (let y = -1.8; y <= 1.8; y += 0.06) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('光墓特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 4, '应创建天幕与尾焰');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('光墓特效：开启时出现天幕、尾焰熄灭；关闭时相反；单件不显示天幕', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const effectMeshes = () => {
    const list = [];
    probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
    return list;
  };
  const veil = probe.root.children.find(c => c.isMesh && c.userData.index === undefined);
  const plume = probe.parts[2].children.find(c => c.userData.index === undefined);
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(plume.visible && !veil.visible);
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(!plume.visible && veil.visible);
  update({ effect: 1, spread: 0 }, { solo: 1, time: 0 });
  assert.equal(effectMeshes().filter(m => m.visible).length, 0, '单件查看冬眠舱时不显示特效');
});

test('光墓动效：反射衰减、边缘辉光、全景切换、尾焰熄灭按序发生', () => {
  const probe = createProbe(), update = exhibit.effects(probe, new Scene());
  const look = probe.parts[0].userData.looks[0];
  probe.pose({ effect: .3 });
  assert.equal(look.uniforms.tomb.value, .3);
  assert.equal(look.uniforms.lights.value, 1, '前段不应提前熄火');
  update({ effect: .3, spread: 0 }, { solo: -1 });
  const veil = probe.root.children.find(c => c.isMesh && c.userData.index === undefined);
  const plume = probe.parts[2].children.find(c => c.userData.index === undefined);
  assert.ok(veil.visible && plume.visible);
  probe.pose({ effect: .8 });
  update({ effect: .8, spread: 0 }, { solo: -1 });
  assert.ok(look.uniforms.lights.value < 1 && look.uniforms.lights.value > 0, '尾焰应在最后阶段渐熄');
  probe.pose({ effect: 1 });
  update({ effect: 1, spread: 0 }, { solo: -1 });
  assert.equal(look.uniforms.lights.value, 0);
  assert.ok(!plume.visible);
});

test('光墓特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh || node.userData.index !== undefined) return;
      values.push(node.position.x, node.scale.x, node.material.uniforms.clock.value, node.material.uniforms.strength.value);
    });
    return values;
  };
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1, spread: 0 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
