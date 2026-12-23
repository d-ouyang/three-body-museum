import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { CAR_INDEX, createProbe } from '../src/model.mjs';
import { CAR, RAIL } from '../src/layout.mjs';

test('文案：标题、开关与观测说明齐全，区分原著与推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], key);
  }
  assert.equal(text.effect.label, '上升');
  for (const key of ['tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], key);
  assert.ok(text.facts.some(f => f.effect === true));
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /原著设定/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /三盏灯/, '应说明三盏灯在原著中的真实出处');
  assert.match(text.about.paragraphs.join(''), /示意/, '应说明比例为分段示意');
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
});

test('适配器：接口齐全，外部标注最多 2 个，锚点覆盖 5 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  for (let i = 0; i < 5; i++) {
    const anchor = exhibit.anchors.part(i, null, { slice: 0.5, effect: false });
    assert.ok(anchor instanceof Vector3, `${i} 号锚点在 50% 剖切时应可见`);
    assert.ok(anchor.z <= 1e-9);
  }
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：深剖时被剖掉的锚点隐藏；运载舱上升时隐藏其编号', () => {
  const shown = [0, 1, 2, 3, 4].filter(i => exhibit.anchors.part(i, null, { slice: 1 }));
  assert.deepEqual(shown, []);
  assert.equal(exhibit.anchors.part(CAR_INDEX, null, { slice: 0, effect: true }), null);
  assert.ok(exhibit.anchors.part(3, null, { slice: 0, effect: true }));
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.4, -0.3, -1).normalize();
  const found = [];
  for (let x = -1.2; x <= 1.4; x += 0.04) {
    for (let y = -2.3; y <= 2.3; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('上升特效：导轨光带不可拾取，开启后拾取结果与相同姿态的模型完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 1);
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1, time: 4 }, { effect: 1, slice: 0.5, time: 6 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: state.time, steady: false });
    assert.ok(extra[0].visible);
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('上升特效：关闭或单件查看时光效隐藏；信号灯辉光只亮到运载舱高度；减少动态效果时不续帧且画面静止', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  const [trail, ...beacons] = extra;
  assert.equal(beacons.length, RAIL.lamps.length);
  probe.pose({ effect: 0 });
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.ok(extra.every(m => !m.visible));
  probe.pose({ effect: 1, time: 6 });
  update({ effect: 1 }, { solo: 3, time: 6 });
  assert.ok(extra.every(m => !m.visible), '单件查看终端站时不显示导轨光效');
  update({ effect: 1 }, { solo: -1, time: 6 });
  const carY = CAR.rest + probe.parts[CAR_INDEX].position.y;
  beacons.forEach((ball, k) => {
    if (RAIL.lamps[k] < carY - 0.01) assert.ok(ball.visible, `${k} 号灯应已点亮`);
    if (RAIL.lamps[k] > carY + 0.05) assert.ok(!ball.visible, `${k} 号灯应未点亮`);
  });
  const capture = () => extra.flatMap(m => [m.visible, m.scale.y, m.material.uniforms.strength.value, m.material.uniforms.clock?.value ?? 0]);
  probe.pose({ effect: 1, time: 1, steady: true });
  assert.equal(update({ effect: 1 }, { solo: -1, time: 1, steady: true }), false);
  const a = capture();
  probe.pose({ effect: 1, time: 8, steady: true });
  update({ effect: 1 }, { solo: -1, time: 8, steady: true });
  assert.deepEqual(capture(), a);
});
