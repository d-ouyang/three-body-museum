import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { paint } from '../src/components.mjs';
import { createProbe } from '../src/model.mjs';
import { optics } from '../src/optics.mjs';
import { orientationFor, pivotFor, SOLO_VIEWS } from '../src/framing.mjs';
import { skyPlate } from '../sky.mjs';

test('文案：区分星环号与星环城，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  assert.match(text.about.credit, /星环城/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /DX3906/);
  assert.equal(text.effect.label, '曲率驱动');
  assert.equal(text.effect.stateOff, '常规推进');
  assert.equal(text.effect.stateOn, '曲率航行');
  for (const fact of text.facts) assert.ok(!/米|公里|\bm\b/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('适配器：接口齐全，外部标注指向 01 与 02，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 1]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i).z <= 1e-9, `${i} 号锚点应位于剖切 50% 后仍可见的一侧`);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：锚点被剖切掉后移出画面，由外壳自动隐藏', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, probe.parts).length() < 5, `${i} 号在 50% 剖切时应可见`);
  probe.pose({ slice: 0.8 });
  const shown = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, probe.parts).length() < 5);
  assert.deepEqual(shown, [0], '剖切 80% 时只剩引擎环后半圈');
});

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.4, -0.3, -1).normalize();
  const found = [];
  for (let x = -3; x <= 1.6; x += 0.05) {
    for (let y = -1.3; y <= 1.3; y += 0.05) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('曲率驱动特效：网格不可拾取，开启后拾取结果与未开启时完全一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 4, '应创建航迹、辉光、涟漪与尾焰');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');

  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('曲率驱动特效：开启时出现航迹与辉光、尾焰熄灭；关闭时相反；单件只在相关部件显示', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const effectMeshes = () => {
    const list = [];
    probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
    return list;
  };
  const plume = probe.parts[3].children.find(c => c.userData.index === undefined);
  const crown = probe.parts[0].children.find(c => c.userData.index === undefined);
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(plume.visible && !crown.visible);
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(!plume.visible && crown.visible);
  assert.ok(effectMeshes().filter(m => m.visible).length >= 3);
  update({ effect: 1, spread: 0 }, { solo: 2, time: 0 });
  assert.equal(effectMeshes().filter(m => m.visible).length, 0, '单件查看生态舱时不显示特效');
});

test('曲率驱动特效：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    const values = [];
    probe.root.traverse(node => {
      if (!node.isMesh || node.userData.index !== undefined) return;
      values.push(node.position.x, node.scale.x, node.material.uniforms.clock.value, node.material.uniforms.strength.value);
    });
    return values;
  };
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  update({ effect: 1, spread: 0 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});

test('参考级材质：环金属、陶瓷、发光体、散热翼与玻璃分通道', () => {
  const roles = new Set(Object.values(paint).map(entry => entry[5]));
  for (const role of [0, 2, 3, 4, 5, 6, 8]) assert.ok(roles.has(role), `缺少材质角色 ${role}`);
  const shader = optics().material().fragmentShader;
  for (const token of ['lightField', 'fresnel', 'ringAlloy', 'sequential', 'distortion', 'vec3 lining', 'sectionSurface']) {
    assert.ok(shader.includes(token), `着色器缺少 ${token}`);
  }
  assert.ok(Object.values(paint).filter(entry => entry[4] > 0).length >= 5);
});

test('机位：六组 solo 具有不同 yaw/tilt 与各自 pivot', () => {
  assert.equal(SOLO_VIEWS.length, 6);
  assert.equal(new Set(SOLO_VIEWS.map(view => view.join(','))).size, 6);
  const rotations = new Set(), pivots = new Set();
  for (let i = 0; i < 6; i++) {
    const q = orientationFor('whole', false, i);
    rotations.add(q.toArray().map(v => v.toFixed(6)).join(','));
    pivots.add(pivotFor(i).toArray().map(v => v.toFixed(5)).join(','));
  }
  assert.equal(rotations.size, 6);
  assert.equal(pivots.size, 6);
});

test('曲率驱动时序：节点先点亮，扭曲其次，航迹形成后尾焰熄灭', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const trail = probe.root.children.find(node => node.isMesh && node.userData.overlay);
  const crown = probe.parts[0].children.find(node => node.isMesh && node.userData.overlay);
  const plume = probe.parts[3].children.find(node => node.isMesh && node.userData.overlay);
  update({ effect: .12, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(!crown.visible && !trail.visible && plume.visible);
  update({ effect: .5, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(crown.visible && !trail.visible && plume.visible);
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(crown.visible && trail.visible && !plume.visible);
  assert.equal(trail.material.uniforms.strength.value, 1);
});

test('拆解：五条引导虚线随位移出现，不拾取且合拢即隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const guides = probe.root.children.filter(node => node.isLine);
  assert.equal(guides.length, 5);
  probe.pose({ spread: 1 });
  update({ effect: 0, spread: 1 }, { solo: -1, mode: 'apart' });
  for (const line of guides) {
    assert.ok(line.visible);
    assert.notEqual(line.raycast, Mesh.prototype.raycast);
    const p = line.geometry.getAttribute('position');
    assert.ok(Math.hypot(p.getX(1) - p.getX(0), p.getY(1) - p.getY(0), p.getZ(1) - p.getZ(0)) > .1);
  }
  probe.pose({ spread: 0 });
  update({ effect: 0, spread: 0 }, { solo: -1, mode: 'whole' });
  assert.ok(guides.every(line => !line.visible));
});

test('交付：离线天幕合法，单 HTML 小于 2 MB 且无外部资源', async () => {
  const image = skyPlate(96, 60);
  assert.equal(image[0], 0xff);
  assert.equal(image[1], 0xd8);
  assert.equal(image[image.length - 2], 0xff);
  assert.equal(image[image.length - 1], 0xd9);
  const file = new URL('../index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  assert.ok((await stat(file)).size < 2 * 1024 * 1024);
  assert.equal((html.match(/data:image\/jpeg;base64,/g) ?? []).length, 1);
  assert.doesNotMatch(html, /src=["']SKY_PLATE["']/);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:\/\//i);
});
