import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

const effectMeshes = probe => {
  const list = [];
  probe.root.traverse(node => { if ((node.isMesh || node.isPoints || node.isLine) && node.userData.index === undefined) list.push(node); });
  return list;
};

test('文案：标题与开关完整，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.match(text.about.credit, /希恩斯/);
  assert.match(text.about.credit, /山杉惠子/);
  assert.match(text.about.credit, /信念中心/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.equal(text.about.paragraphs.length, 2);
  assert.equal(text.effect.label, '打上钢印');
  for (const key of ['tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  for (const fact of text.facts) assert.ok(!/米|公里/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注指向 01 与 05，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 4]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时只有命题平台被剖掉，剖切 90% 时全部隐藏', () => {
  const probe = createProbe();
  const shown = () => [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, {}).length() < 5);
  probe.pose({ slice: 0.5 });
  assert.deepEqual(shown(), [0, 1, 2, 4, 5]);
  probe.pose({ slice: 0.9 });
  assert.deepEqual(shown(), []);
  probe.pose({});
  assert.deepEqual(shown(), [0, 1, 2, 3, 4, 5]);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.4, -0.3, -1).normalize();
  const found = [];
  for (let x = -2; x <= 2; x += 0.04) {
    for (let y = -0.6; y <= 2.6; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('钢印特效：特效网格与点云不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 8, '应创建扫描光幕、涟漪、信号链路、锁定准星以及点云');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    // Pads close while stamping, so compare against a plain probe in the same state.
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('钢印特效：开启时扫描光幕、链路与准星出现；关闭时全部隐藏；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const fx = () => effectMeshes(probe).filter(m => m.isMesh && m.material.uniforms?.strength && m.visible && !m.isPoints);
  probe.pose({ effect: 0 });
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.equal(fx().filter(m => m.material.uniforms.shift).length, 0);
  probe.pose({ effect: 1 });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(fx().length >= 6);
  update({ effect: 1, spread: 0 }, { solo: 2, time: 0 });
  assert.equal(fx().filter(m => m.material.uniforms.shift).length, 0, '单件查看座椅时不显示特效');
  update({ effect: 1, spread: 0 }, { solo: 4, time: 0 });
  assert.equal(fx().filter(m => m.material.uniforms.shift).length, 2, '单件查看全息脑云时只显示锁定准星');
  assert.equal(probe.finishes.stamp.value, 1, '点云与扫描环由共享 stamp 驱动');
});

test('钢印特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.material?.uniforms) return;
      values.push(node.position.x, node.position.y, node.rotation.y, node.scale.x, node.material.uniforms.clock?.value ?? 0, node.material.uniforms.strength?.value ?? 0);
    });
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  const keep = update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
  assert.notEqual(keep, true, '减少动态效果时不请求续帧');
});
