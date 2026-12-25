import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { paint } from '../src/components.mjs';
import { createProbe } from '../src/model.mjs';
import { optics } from '../src/optics.mjs';
import { SOLO_VIEWS, orientationFor, pivotFor } from '../src/framing.mjs';
import { skyPlate } from '../sky.mjs';

test('文案：注明 NO.042 来源与原作者，声明简化重制与非官方同人', () => {
  const { text } = exhibit;
  assert.match(text.title, /环矛级重巡/);
  assert.match(text.description, /NO\.042/);
  assert.match(text.about.credit, /NO\.042/);
  assert.match(text.about.credit, /Anonymous1793155488/);
  assert.match(text.about.credit, /亚洲舰队/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /3body\.nianan\.site/);
  assert.match(text.directoryNote, /非原作者资产/);
  assert.equal(text.effect.label, '光矛充能');
  assert.equal(text.effect.stateOff, '待机');
  assert.equal(text.effect.stateOn, '充能');
  for (const fact of text.facts) {
    assert.ok(!/米|公里|\bm\b|\bkm\b/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
  }
});

test('适配器：接口齐全，外部标注与锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) {
    assert.ok(exhibit[key], key);
  }
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 2, 4]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i) instanceof Vector3);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：50% 剖切时六组锚点可见；剖得更深后被剖掉的锚点移出画面', () => {
  const at50 = Array.from({ length: 6 }, (_, i) => exhibit.anchors.part(i, null, { slice: 0.5 }));
  for (const anchor of at50) assert.ok(anchor.length() < 5, '50% 剖切时锚点应可见');
  const deeper = Array.from({ length: 6 }, (_, i) => exhibit.anchors.part(i, null, { slice: 0.8 }));
  const shown = deeper.filter(anchor => anchor.length() < 5);
  assert.ok(shown.length >= 1 && shown.length < 6, '剖切 80% 时部分锚点应隐藏');
  assert.ok(exhibit.anchors.part(0, null, { slice: 0.9 }).length() > 5, '环阵远端锚点在深剖时应隐藏');
});

const probes = () => [
  [0, 0.4, 0], [0.02, 0.15, 0], [1.0, 0, 0], [-0.445, 0.108, 0], [-1.02, 0, 0], [-0.5, -0.2, 0]
];
function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = [];
  for (const [x, y, z] of probes()) {
    ray.set(new Vector3(x, y, z + 3), new Vector3(0, 0, -1));
    found.push(probe.pick(ray));
  }
  return found;
}

test('光矛充能特效：网格不可拾取，开启后拾取结果与未开启时一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) extra.push(node); });
  assert.ok(extra.length >= 8, '应创建尾焰、光环、涟漪、矛尖光团与光束');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 3, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('光矛充能特效：开闭时尾焰与环光/光束相反，单件查看其他部件时全部隐藏', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const effectMeshes = () => {
    const list = [];
    probe.root.traverse(node => { if (node.isMesh && node.userData.overlay) list.push(node); });
    return list;
  };
  const plume = () => probe.parts[4].children.find(c => c.isMesh && c.userData.overlay);
  const aura = () => probe.parts[0].children.find(c => c.isMesh && c.userData.overlay);
  update({ effect: 0, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(plume().visible && !aura().visible, '待机时应显示喷口尾焰、不显示环光');
  update({ effect: 1, spread: 0 }, { solo: -1, time: 0 });
  assert.ok(!plume().visible && aura().visible, '充能时应隐藏尾焰、点亮环光');
  assert.ok(effectMeshes().filter(m => m.visible).length >= 6, '充能时应同时看到环光、涟漪与光束');
  update({ effect: 1, spread: 0 }, { solo: 3, time: 0 });
  assert.equal(effectMeshes().filter(m => m.visible).length, 0, '单件查看贮舱群时不显示特效');
});

test('光矛充能时序：环光先亮，随后矛尖光团出现，最后射出光束并熄灭尾焰', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const aura = probe.parts[0].children.find(c => c.isMesh && c.userData.overlay);
  const lanceMeshes = probe.parts[2].children.filter(c => c.isMesh && c.userData.overlay);
  assert.equal(lanceMeshes.length, 3, '矛尖光团 + 外光束 + 光束核心');
  const plume = probe.parts[4].children.find(c => c.isMesh && c.userData.overlay);
  update({ effect: 0.05, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(!aura.visible && !lanceMeshes[0].visible && plume.visible, '初始阶段只有尾焰');
  update({ effect: 0.3, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(aura.visible && !lanceMeshes[0].visible && !lanceMeshes[1].visible, '中期点亮环光但未射出光束');
  update({ effect: 0.62, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(aura.visible && lanceMeshes[0].visible && lanceMeshes[1].visible, '后期出现矛尖光团与光束');
  update({ effect: 1, spread: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(aura.visible && lanceMeshes[1].visible && !plume.visible, '充满后尾焰熄灭');
  assert.equal(lanceMeshes[2].material.uniforms.strength.value, 1);
});

test('光矛充能特效：减少动态效果时画面不随时间变化', () => {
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

test('材质与着色器：通道齐全，片元含光场、菲涅尔、楔形剖切与内衬', () => {
  const roles = new Set(Object.values(paint).map(entry => entry[5]));
  for (const role of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) assert.ok(roles.has(role), `缺少材质角色 ${role}`);
  const opticsKit = optics();
  const shader = opticsKit.material().fragmentShader;
  for (const token of ['lightField', 'fresnel', 'hull(', 'lining(', 'sequential', '#ifdef HULL', 'distanceToCut', 'emission']) {
    assert.ok(shader.includes(token), `着色器缺少 ${token}`);
  }
  assert.equal(opticsKit.material(true).defines.HULL, 1);
  assert.equal(opticsKit.material(false).defines.HULL, undefined);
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
    assert.ok(Math.hypot(p.getX(1) - p.getX(0), p.getY(1) - p.getY(0), p.getZ(1) - p.getZ(0)) > 0.1);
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
