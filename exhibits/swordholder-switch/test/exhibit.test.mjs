import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';
import { CLOCK } from '../src/layout.mjs';

test('文案：页面字段齐全，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, key);
  }
  assert.ok(text.name.length <= 6, '名称在手机竖屏上不能过长');
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  assert.equal(text.facts.length, 4);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /死神永生/);
  assert.match(text.about.credit, /16:27:58/);
  const fx = text.effect;
  assert.equal(fx.label, '最后十分钟');
  for (const key of ['tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(fx[key], key);
  assert.match(fx.notifyOn, /16:17:34/);
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
});

test('适配器：接口齐全，外部标注指向白墙与开关，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [3, 0]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
  assert.equal(exhibit.enterPart, 0);
});

test('编号标注：50% 剖切时 6 个编号都在，深剖后被剖掉的编号隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts), `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.8 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts));
  assert.deepEqual(shown, [5], '剖切 80% 时只剩大厅岩基的编号');
});

const effectMeshes = probe => {
  const list = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
  return list;
};

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.3, -0.7, -0.6).normalize();
  const found = [];
  for (let x = -1.4; x <= 1.4; x += 0.05) {
    for (let y = -0.6; y <= 1.2; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('最后十分钟：特效网格不可拾取，开启后拾取结果与未挂特效时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.ok(extra.length >= 5, '应创建倒计时屏、警示灯光晕与全息光束');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1, steady: true }, { effect: 1, slice: 0.5, steady: true }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: true });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('最后十分钟：时钟从 16:17:34 起走秒、倒计时从 10:00 递减；减少动态效果时定格', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const screen = probe.parts[3].children.find(c => c.material?.uniforms?.secs);
  assert.ok(screen, '弧形白墙上应挂倒计时屏');
  assert.equal(update({ effect: 0 }, { time: 1 }), false);
  assert.equal(screen.visible, false);
  assert.equal(update({ effect: 1 }, { time: 4, steady: false }), true, '走秒时需要持续重绘');
  assert.equal(screen.material.uniforms.secs.value, CLOCK.start);
  update({ effect: 1 }, { time: 9.6, steady: false });
  assert.equal(screen.material.uniforms.secs.value, CLOCK.start + 5);
  assert.equal(screen.material.uniforms.left.value, CLOCK.warning - 5);
  update({ effect: 1 }, { time: 4000, steady: false });
  assert.equal(screen.material.uniforms.secs.value, CLOCK.end, '时钟停在威慑终止的 16:27:58');
  assert.equal(screen.material.uniforms.left.value, 0);

  const capture = () => effectMeshes(probe).flatMap(m => [m.visible, ...Object.values(m.material.uniforms).map(u => u.value?.isVector3 ? 0 : u.value)]);
  update({ effect: 0 }, { time: 0 });
  assert.equal(update({ effect: 1 }, { time: 1, steady: true }), false);
  assert.equal(screen.material.uniforms.secs.value, CLOCK.start);
  const a = capture();
  update({ effect: 1 }, { time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});

test('最后十分钟：单件查看时只显示所属部件的特效', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  update({ effect: 1 }, { solo: -1, time: 0 });
  assert.ok(effectMeshes(probe).every(m => m.visible));
  update({ effect: 1 }, { solo: 0, time: 0 });
  assert.equal(effectMeshes(probe).filter(m => m.visible).length, 0, '单件查看红色开关时不显示墙面特效');
  update({ effect: 1 }, { solo: 2, time: 0 });
  const shown = effectMeshes(probe).filter(m => m.visible);
  assert.ok(shown.length === 1 && shown[0].userData.owner === 2, '单件查看全息按钮时只显示投影光束');
});
