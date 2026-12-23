import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：原著依据、推演说明与非官方同人声明齐全', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], `缺少 ${key}`);
  }
  assert.match(text.about.credit, /死神永生/);
  assert.match(text.about.credit, /把字刻在石头上/);
  assert.match(text.about.credit, /墓碑/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.equal(text.about.paragraphs.length, 2);
  assert.equal(text.effect.label, '十万年灯');
  for (const key of ['tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.ok(text.facts.some(f => f.effect), '事实区应包含开关状态');
  for (const fact of text.facts) assert.ok(!/米|公里/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
});

test('适配器：接口齐全，外部标注指向 01 与 02，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 1]);
  for (let i = 0; i < 6; i++) {
    const anchor = exhibit.anchors.part(i);
    assert.ok(anchor instanceof Vector3);
    assert.ok(anchor.z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：锚点被剖切掉后返回 null，由外壳隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.95 });
  for (let i = 0; i < 6; i++) assert.equal(exhibit.anchors.part(i, probe.parts), null, `${i} 号在 95% 剖切时应隐藏`);
});

function effectMeshes(probe) {
  const list = [];
  probe.root.traverse(node => { if ((node.isMesh || node.isPoints) && node.userData.index === undefined) list.push(node); });
  return list;
}

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(-0.3, -0.35, -1).normalize();
  const found = [];
  for (let x = -1.8; x <= 2.2; x += 0.05) {
    for (let y = -1.3; y <= 2.4; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('十万年灯：特效网格不可拾取，开启后拾取结果与同状态无特效时一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 10, '应创建灯晕、光池、门口光与冰晶');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }, { effect: 1 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('十万年灯：关闭时无特效；开启时灯晕与门口光出现；单件只显示相关特效', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectMeshes(probe).filter(m => m.visible);
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(visible().length, 0);
  update({ effect: 1 }, { solo: -1, time: 0 });
  const halos = probe.parts[4].children.filter(c => c.userData.index === undefined);
  const door = probe.parts[0].children.filter(c => c.userData.index === undefined);
  assert.ok(halos.length === 7 && halos.every(h => h.visible), '七盏灯都应亮起');
  assert.ok(door.length >= 3 && door.every(m => m.visible));
  update({ effect: 1 }, { solo: 4, time: 0 });
  assert.ok(visible().every(m => m.parent === probe.parts[4]) && visible().length === 7);
  update({ effect: 1 }, { solo: 5, time: 0 });
  assert.equal(visible().length, 0, '单件查看座位时不显示特效');
});

test('十万年灯：减少动态效果时画面不随时间变化，更新函数不请求续帧', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => effectMeshes(probe).flatMap(m => [m.visible, m.material.uniforms.clock.value, m.material.uniforms.strength.value]);
  assert.equal(update({ effect: 1 }, { solo: -1, time: 1, steady: true }), false);
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
  probe.pose({ effect: 1, time: 1, steady: true });
  const uniforms = probe.parts[0].children[0].material.uniforms;
  const clock = uniforms.clock.value;
  probe.pose({ effect: 1, time: 9, steady: true });
  assert.equal(uniforms.clock.value, clock);
  assert.equal(update({ effect: 1 }, { solo: -1, time: 2, steady: false }), true);
});
