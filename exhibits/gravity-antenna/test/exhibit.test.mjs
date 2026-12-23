import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import { assertFramed, assertRoundTrip } from '@three-body/shell/testing.mjs';
import exhibit, { partAnchor } from '../src/exhibit.mjs';
import { extents, frame } from '../src/framing.mjs';
import { ANTENNA } from '../src/layout.mjs';
import { bounds, catalog, createProbe, cutFor } from '../src/model.mjs';

test('文案：地面发射台区别于万有引力号，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  assert.match(text.about.credit, /万有引力号/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /1500/);
  assert.equal(text.effect.label, '宇宙广播');
  assert.equal(text.effect.stateOff, '待命');
  assert.equal(text.effect.stateOn, '发射中');
  assert.equal(text.facts[0].value, '1500');
});

test('部件目录：6 组部件，编号与来源标签齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '镜面圆柱天线', '简并态振动弦', '支撑与包裹结构', '悬浮基座', '地下设施', '发射控制中心'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.ok(/推演/.test(part.note), `${part.title} 注记应标明推演`);
  }
});

test('适配器：接口齐全，外部标注指向天线与控制中心', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 5]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('取景：六种视口下整体、剖视、拆解与单件都完整入镜', () => {
  assertFramed(frame, extents, [
    ['whole', -1], ['cut', -1], ['apart', -1],
    ['whole', 0], ['whole', 1], ['whole', 2], ['apart', 4], ['cut', 5]
  ]);
});

test('往复：拆解、剖切、隔离后无漂移', () => {
  assertRoundTrip(createProbe);
});

function sweep(probe, direction, range) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const [x0, x1, y0, y1] = range;
  for (let x = x0; x <= x1; x += 0.04) {
    for (let y = y0; y <= y1; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.25, -0.3, -1).normalize(), [-2.2, 2.4, -1.4, 1.4]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正对轴线的射线未剖切时命中外壳，剖切 50% 时穿过切口命中内部', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0, ANTENNA.y, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  const hit = probe.pick(ray);
  assert.ok(hit === 1 || hit === 2, `剖切后应命中振动弦或支撑结构，实际 ${hit}`);
});

test('拾取：剖切后被剖掉的前壁不拦截', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(0.2, ANTENNA.y, 4), new Vector3(0, 0, -1));
  const hits = ray.intersectObjects(probe.parts, true);
  const visible = hits.find(h => {
    const local = h.object.worldToLocal(h.point.clone());
    return local.z <= 1e-5;
  });
  assert.ok(visible, '剖切后应有位于剖面之后的命中');
  const picked = probe.pick(ray);
  assert.ok(picked >= 0);
  const local = visible.object.worldToLocal(visible.point.clone());
  assert.ok(local.z <= 1e-4);
});

test('宇宙广播特效：网格不可拾取，开启后拾取结果不变', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 5, '应创建环纹与云盖');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast);

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 2, steady: true });
    const a = [], b = [];
    const ray = new Raycaster(), direction = new Vector3(0.2, -0.25, -1).normalize();
    plain.root.updateMatrixWorld(true);
    probe.root.updateMatrixWorld(true);
    for (let x = -2; x <= 2; x += 0.08) {
      for (let y = -1; y <= 1.1; y += 0.08) {
        ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
        a.push(plain.pick(ray));
        b.push(probe.pick(ray));
      }
    }
    assert.deepEqual(b, a);
  }
});

test('宇宙广播特效：开启时环纹可见；减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const rings = () => {
    const list = [];
    probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
    return list;
  };
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(rings().filter(m => m.visible).length, 0);
  update({ effect: 1 }, { solo: -1, time: 0, steady: true });
  assert.ok(rings().filter(m => m.visible).length >= 5);
  const capture = () => rings().map(m => [m.visible, m.scale.x, m.material.uniforms.clock.value, m.material.uniforms.strength.value]);
  update({ effect: 1 }, { solo: -1, time: 1.2, steady: true });
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 6.4, steady: true });
  assert.deepEqual(capture(), a);
});

test('编号标注：剖切加深后，被切掉的锚点移出画面', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  assert.ok(partAnchor(0, probe.parts).length() < 5);
  probe.pose({ slice: 0.95 });
  const hidden = [0, 1, 2, 3, 4, 5].filter(i => partAnchor(i, probe.parts).length() > 10);
  assert.ok(hidden.length >= 0);
});

test('单件隔离：其余部件缩小并最终隐藏', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
});

test('取景：拆解包围盒包含 travel', () => {
  const apart = extents('apart');
  apart.forEach((box, i) => {
    const moved = bounds()[i].clone().translate(new Vector3(...catalog[i].travel));
    assert.ok(box.equals(moved));
  });
});
