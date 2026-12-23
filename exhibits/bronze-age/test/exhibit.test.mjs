import test from 'node:test';
import assert from 'node:assert/strict';
import { LineSegments, Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';

test('适配器：接口齐全，外部标注不超过 2 个，6 个编号锚点在 50% 剖切后仍可见', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.ok(exhibit.anchors.exterior.length <= 2);
  assert.equal(exhibit.sound.chime.length, 6);
  const probe = createProbe();
  probe.pose({});
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts) instanceof Vector3, `${i} 号整体视图应有锚点`);
  probe.pose({ slice: 0.5 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [0, 1, 3, 4, 5], '50% 剖切时只隐藏左舷舱段上的编号');
});

test('锚点：拆解时侧舷舱段的编号跟随左舷舱段移动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const point = exhibit.anchors.part(2, probe.parts);
  const rest = exhibit.anchors.part(2);
  assert.ok(point.z < rest.z - 0.3);
});

function effectNodes(probe) {
  const list = [];
  probe.root.traverse(node => { if ((node.isMesh || node.isLineSegments) && node.userData.index === undefined) list.push(node); });
  return list;
}

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.35, 1).normalize();
  const found = [];
  for (let x = -3.4; x <= 2.6; x += 0.06) {
    for (let y = -1.4; y <= 1.8; y += 0.06) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('归航特效：尾焰与星尘不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectNodes(probe);
  assert.ok(extra.length >= 8, '应创建七道尾焰与星尘');
  for (const node of extra) {
    assert.notEqual(node.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
    assert.notEqual(node.raycast, LineSegments.prototype.raycast, '星尘必须不可拾取');
  }
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }, { effect: 1 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('归航特效：灯光随时间逐层亮起；关闭时尾焰与星尘隐藏；单件只在引擎上显示尾焰', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const plumes = probe.parts[4].children.filter(c => c.userData.effect);
  const dust = probe.root.children.find(c => c.userData.effect);
  assert.equal(plumes.length, 7);
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.ok(plumes.every(p => !p.visible) && !dust.visible);
  assert.equal(probe.lights.value, 0);
  update({ effect: 1 }, { solo: -1, time: 10 });
  const early = probe.lights.value;
  update({ effect: 1 }, { solo: -1, time: 11.5 });
  const later = probe.lights.value;
  update({ effect: 1 }, { solo: -1, time: 20 });
  assert.ok(early < 0.05 && later > early && later < 1, '灯光应逐步亮起');
  assert.equal(probe.lights.value, 1);
  assert.ok(plumes.every(p => p.visible) && dust.visible);
  update({ effect: 1 }, { solo: 1, time: 21 });
  assert.ok(plumes.every(p => !p.visible) && !dust.visible, '单件查看舰首时不显示尾焰');
  update({ effect: 1 }, { solo: 4, time: 22 });
  assert.ok(plumes.every(p => p.visible) && !dust.visible, '单件查看引擎时显示尾焰');
});

test('归航特效：减少动态效果时立即全亮，画面不随时间变化，也不请求续帧', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [probe.lights.value, probe.burn.value];
    for (const node of effectNodes(probe)) {
      values.push(node.visible, node.position.x);
      for (const uniform of Object.values(node.material.uniforms)) if (typeof uniform.value === 'number') values.push(uniform.value);
    }
    return values;
  };
  const keep = update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  assert.equal(probe.lights.value, 1);
  assert.notEqual(keep, true);
  const a = capture();
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
