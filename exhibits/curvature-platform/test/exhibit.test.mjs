import test from 'node:test';
import assert from 'node:assert/strict';
import { LineSegments, Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

const effectMeshes = probe => {
  const list = [];
  probe.root.traverse(node => {
    if ((node.isMesh || node.isLine || node.isLineSegments) && node.userData.index === undefined) list.push(node);
  });
  return list;
};

test('文案：标题与开关完整，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.match(text.about.credit, /维德/);
  assert.match(text.about.credit, /程心/);
  assert.match(text.about.credit, /021/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.equal(text.about.paragraphs.length, 2);
  assert.equal(text.effect.label, '曲率实验');
  for (const key of ['tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
});

test('适配器：接口齐全，外部标注指向 01 与 04，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 3]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时控制窗口隐藏，剖切 90% 时样本附近锚点隐藏', () => {
  const probe = createProbe();
  const shown = () => [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts, {}).length() < 5);
  probe.pose({ slice: 0.5 });
  assert.ok(shown().includes(0) && shown().includes(3) && shown().includes(4));
  assert.ok(!shown().includes(5), '控制窗口在 z=0.18，剖切 50% 后应隐藏');
  probe.pose({ slice: 0.95 });
  assert.ok(!shown().includes(3));
  probe.pose({});
  assert.deepEqual(shown(), [0, 1, 2, 3, 4, 5]);
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.4, -0.3, -1).normalize();
  const found = [];
  for (let x = -2; x <= 2; x += 0.05) {
    for (let y = -0.3; y <= 2.2; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('曲率特效：特效网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 4, '应创建空间网格与扰动涟漪');
  for (const mesh of extra) {
    const proto = mesh.isLineSegments ? LineSegments.prototype.raycast : Mesh.prototype.raycast;
    assert.notEqual(mesh.raycast, proto, '特效必须不可拾取');
  }

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('曲率特效：开启时网格与涟漪出现；关闭时全部隐藏；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const fx = () => effectMeshes(probe).filter(m => m.visible);
  probe.pose({ effect: 0 });
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.equal(fx().length, 0);
  probe.pose({ effect: 1 });
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(fx().length >= 4);
  update({ effect: 1, spread: 0 }, { solo: 1, time: 0 });
  assert.equal(fx().length, 0, '单件查看金属平台时不显示特效');
  update({ effect: 1, spread: 0 }, { solo: 2, time: 0 });
  assert.equal(fx().filter(m => m.isLineSegments).length, 1, '单件查看透明罩时只显示空间网格');
  update({ effect: 1, spread: 0 }, { solo: 3, time: 0 });
  assert.equal(fx().filter(m => m.isMesh).length, 3, '单件查看样本台时只显示涟漪');
  assert.equal(probe.finishes.warp.value, 1, '管道红炽由共享 warp 驱动');
});

test('曲率特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.material?.uniforms) return;
      values.push(node.position.x, node.position.y, node.rotation.y, node.scale.x, node.material.uniforms.clock?.value ?? 0, node.material.uniforms.strength?.value ?? 0, node.material.uniforms.warp?.value ?? 0);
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
