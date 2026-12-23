import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Points, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('文案：原著依据、推演说明与非官方同人声明齐全', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], `缺少 ${key}`);
  }
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /歌者/);
  assert.match(text.about.credit, /封装力场/);
  assert.match(text.about.credit, /光速/);
  assert.equal(text.about.paragraphs.length, 2);
  assert.equal(text.effect.label, '降维打击');
  assert.equal(text.effect.stateOff, '封装隔离');
  assert.equal(text.effect.stateOn, '二维跌落');
  for (const key of ['tipOff', 'tipOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
});

test('适配器：接口齐全，外部标注指向 01 与 05，锚点覆盖 5 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 4]);
  for (let i = 0; i < 5; i++) {
    const anchor = exhibit.anchors.part(i);
    assert.ok(anchor instanceof Vector3);
    assert.ok(anchor.z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：剖切 50% 时全部可见；剖到底时被剖掉的锚点返回 null，纸条不受剖切', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 5; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.95 });
  const shown = [0, 1, 2, 3, 4].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [0]);
});

test('编号标注：太空艇锚点跟随下沉深度', () => {
  const probe = createProbe();
  probe.pose({});
  const rest = exhibit.anchors.part(3, probe.parts).y;
  probe.pose({ effect: 1, steady: true });
  assert.ok(exhibit.anchors.part(3, probe.parts).y < rest - 0.05);
});

function effectNodes(probe) {
  const list = [];
  probe.root.traverse(node => { if ((node.isMesh || node.isPoints) && node.userData.index === undefined) list.push(node); });
  return list;
}

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.45, -1).normalize();
  const found = [];
  for (let x = -2.2; x <= 2.2; x += 0.05) {
    for (let y = -1.4; y <= 2.4; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('降维打击特效：网格与粒子不可拾取，开启后拾取结果与同状态无特效时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectNodes(probe);
  assert.ok(extra.length >= 5, '应创建空间流粒子与逐层切片');
  assert.ok(extra.some(node => node instanceof Points));
  for (const node of extra) {
    assert.notEqual(node.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
    assert.notEqual(node.raycast, Points.prototype.raycast, '特效粒子必须不可拾取');
  }
  for (const state of [{ effect: 1, spread: 1, time: 2 }, { effect: 1, slice: 0.5, time: 4 }, { effect: 1, time: 6 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: state.time, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('降维打击特效：关闭时隐藏；开启时出现；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectNodes(probe).filter(n => n.visible).length;
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(visible(), 0);
  probe.pose({ effect: 1, time: 1 });
  update({ effect: 1 }, { solo: -1, time: 1 });
  assert.ok(visible() >= 5);
  update({ effect: 1 }, { solo: 1, time: 1 });
  assert.equal(visible(), 0, '单件查看封装力场时不显示跌落特效');
  update({ effect: 1 }, { solo: 3, time: 1 });
  assert.ok(effectNodes(probe).filter(n => n.visible).every(n => n.parent === probe.parts[3]));
});

test('降维打击特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    for (const node of effectNodes(probe)) {
      values.push(node.position.x, node.position.y, node.scale.x);
      for (const uniform of Object.values(node.material.uniforms)) {
        if (typeof uniform.value === 'number') values.push(uniform.value);
      }
    }
    probe.root.traverse(node => {
      if (node.userData.index === undefined || !node.material?.uniforms) return;
      values.push(node.position.y);
      for (const uniform of Object.values(node.material.uniforms)) {
        if (typeof uniform.value === 'number') values.push(uniform.value);
      }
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
