import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：页面字段齐全，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, `缺少 ${key}`);
  }
  assert.equal(text.name, '秦一号');
  assert.equal(text.english, 'QIN ONE');
  assert.match(text.icon, /^data:image\/svg\+xml,/);
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `开关缺少 ${key}`);
  assert.equal(text.effect.label, '运算开始');
  assert.equal(text.facts.length, 4);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /刘慈欣/);
});

test('文案：方阵边长取原著的六公里，档案不出现原著之外的数字尺寸', () => {
  const side = exhibit.text.facts.find(f => f.icon === 'length');
  assert.equal(side.value, '6');
  assert.equal(side.unit, '公里');
  for (const part of exhibit.catalog) assert.ok(!/\d+\s*(米|公里)/.test(part.detail + part.note));
});

test('适配器：接口齐全，外部标注指向 01 与 03，锚点覆盖 6 组模块', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 2]);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 6; i++) {
    const point = exhibit.anchors.part(i);
    assert.ok(point instanceof Vector3);
    assert.ok(point.x <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时全部可见，剖切更深时被切掉的锚点隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.75 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [4, 5], '剖切 75% 时只剩最左侧的内存与外存编号');
});

function effectMeshes(probe) {
  const list = [];
  probe.root.traverse(node => {
    if (node.isMesh && !node.isInstancedMesh && node.userData.index === undefined) list.push(node);
  });
  return list;
}

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.8, -0.5).normalize();
  const found = [];
  for (let x = -1.6; x <= 1.6; x += 0.06) {
    for (let z = -2.4; z <= 1.8; z += 0.06) {
      ray.set(new Vector3(x, 0.2, z).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('运算开始：特效网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 5, '应创建总线数据流与四鼎火焰');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('运算开始：开启时出现数据流与鼎火并持续重绘，关闭时熄灭；单件只在相关模块显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectMeshes(probe).filter(m => m.visible).length;
  assert.equal(update({ effect: 0 }, { solo: -1, time: 0 }), false);
  assert.equal(visible(), 0);
  assert.equal(update({ effect: 1 }, { solo: -1, time: 0.1 }), true);
  assert.equal(visible(), effectMeshes(probe).length);
  update({ effect: 1 }, { solo: 0, time: 0.2 });
  assert.equal(visible(), 4, '单件查看金字塔时只显示四鼎火焰');
  update({ effect: 1 }, { solo: 2, time: 0.3 });
  assert.equal(visible(), 0, '单件查看 CPU 时不显示附加特效');
});

test('运算开始：运算时钟只在开启且允许动态时前进；减少动态效果时画面静止', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const run = probe.finishes.run;
  update({ effect: 1 }, { time: 1 });
  const start = run.value;
  update({ effect: 1 }, { time: 1.05 });
  assert.ok(run.value > start, '运算中时钟应前进');
  const frozen = run.value;
  update({ effect: 0 }, { time: 1.1 });
  assert.equal(run.value, frozen, '待机时时钟停止');
  assert.equal(update({ effect: 1 }, { time: 2, steady: true }), false, '减少动态效果时不续帧');
  update({ effect: 1 }, { time: 7.3, steady: true });
  assert.equal(run.value, frozen, '减少动态效果时时钟不动');
});
