import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，区分原著与推演，声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], `缺少 ${key}`);
  }
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `effect.${key}`);
  assert.equal(text.effect.label, '摆动');
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /伏羲/);
  assert.match(text.about.credit, /墓碑/);
  for (const fact of text.facts) assert.ok(!/\d\s*(米|公里)/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注不超过 2 个，锚点覆盖 6 组部件且 50% 剖切后仍可见', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  assert.equal(exhibit.sound.chime.length, 6);
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts) instanceof Vector3, `${i} 号在 50% 剖切时应可见`);
});

test('编号标注：锚点被剖切掉后返回 null；摆锤编号跟随摆动', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.95 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [5], '剖切 95% 时只剩朝歌石摆');
  probe.pose({});
  const rest = exhibit.anchors.part(2, probe.parts);
  probe.pose({ effect: 1, time: 0 });
  const raised = exhibit.anchors.part(2, probe.parts);
  assert.ok(raised.y > rest.y + 0.3 && raised.z < rest.z - 0.8, '释放位置的摆锤编号应随摆锤升高并移向绞车');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(-0.5, -0.2, -1).normalize();
  const found = [];
  for (let x = -3.2; x <= 2.6; x += 0.05) {
    for (let y = -0.6; y <= 3.4; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('摆动特效：网格不可拾取，开启后拾取结果与同状态的模型完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 3, '应创建主摆轨迹、石摆轨迹与平台软影');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, time: 2.2 }, { effect: 1, spread: 1, time: 0.7 }, { effect: 1, slice: 0.5, time: 4 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: state.time, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('摆动特效：开启时显示轨迹弧、影子随摆锤移动；单件查看时隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const [trail] = probe.parts[2].children.filter(c => c.userData.index === undefined && c.isMesh);
  const [shadow] = probe.parts[4].children.filter(c => c.userData.index === undefined && c.isMesh);
  probe.pose({});
  update({ effect: 0, spread: 0 }, { solo: -1 });
  assert.ok(!trail.visible && shadow.visible);
  assert.ok(Math.abs(shadow.position.z) < 1e-9);
  probe.pose({ effect: 1, time: 0.8 });
  update({ effect: 1, spread: 0 }, { solo: -1 });
  assert.ok(trail.visible);
  assert.ok(Math.abs(shadow.position.z) > 0.2, '影子应随摆锤离开正下方');
  update({ effect: 1, spread: 0 }, { solo: 1 });
  assert.ok(!trail.visible && !shadow.visible);
  update({ effect: 1, spread: 1 }, { solo: -1 });
  assert.ok(!shadow.visible, '拆解时影子隐藏');
});

test('摆动特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [probe.parts[2].userData.swing.rotation.x];
    probe.root.traverse(node => {
      if (!node.isMesh || node.userData.index !== undefined) return;
      values.push(node.position.z, ...Object.values(node.material.uniforms).map(u => (typeof u.value === 'number' ? u.value : 0)));
    });
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
