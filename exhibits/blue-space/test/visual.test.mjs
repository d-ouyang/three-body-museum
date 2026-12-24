import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { Raycaster, Vector3 } from 'three';
import { paint } from '../src/components.mjs';
import { foldEffects } from '../src/effects.mjs';
import { orientationFor, pivotFor, SOLO_VIEWS } from '../src/framing.mjs';
import { createProbe } from '../src/model.mjs';
import { optics } from '../src/optics.mjs';
import { skyPlate } from '../sky.mjs';

test('材质角色：陶瓷壳体、金属、发光体、散热板与透光玻璃分通道', () => {
  const roles = new Set(Object.values(paint).map(entry => entry[5]));
  for (const role of [0, 1, 2, 3]) assert.ok(roles.has(role), `缺少材质角色 ${role}`);
  assert.ok(Object.values(paint).filter(entry => entry[4] > 0).length >= 5, '应有多个独立发光材质');
  const finish = optics();
  const shell = finish.material('skin');
  assert.match(shell.fragmentShader, /lightField/);
  assert.match(shell.fragmentShader, /fresnel/);
  assert.match(shell.fragmentShader, /spot\(r, KEY, 145\.\)/);
  assert.match(shell.fragmentShader, /vec3 lining/);
  assert.match(shell.fragmentShader, /float window = step/);
  assert.match(finish.material('core').fragmentShader, /Radiator cells/);
});

test('机位：六组部件具有不同的 yaw/tilt 与各自的旋转中心', () => {
  assert.equal(SOLO_VIEWS.length, 6);
  assert.equal(new Set(SOLO_VIEWS.map(view => view.join(','))).size, 6);
  const rotations = new Set();
  const pivots = [];
  for (let i = 0; i < 6; i++) {
    const q = orientationFor('whole', false, i);
    rotations.add([q.x, q.y, q.z, q.w].map(v => v.toFixed(6)).join(','));
    pivots.push(pivotFor(i));
  }
  assert.equal(rotations.size, 6);
  assert.equal(new Set(pivots.map(v => v.toArray().map(n => n.toFixed(5)).join(','))).size, 6);
});

test('四维共振：碎片与三道共振环同步显隐，全部不可拾取', () => {
  const probe = createProbe();
  const update = foldEffects(probe);
  const field = probe.root.getObjectByName('四维碎片与共振辉光');
  assert.ok(field);
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  assert.equal(field.visible, true);
  assert.equal(field.children.length, 10);
  const ray = new Raycaster(new Vector3(0, 2, 0), new Vector3(0, -1, 0));
  for (const node of field.children) {
    assert.equal(node.userData.overlay, true);
    assert.equal(ray.intersectObject(node).length, 0);
  }
  update({ effect: 0 }, { solo: -1, time: 2, steady: true });
  assert.equal(field.visible, false);
});

test('四维共振：减少动态效果时附件姿态不随时间变化', () => {
  const probe = createProbe();
  const update = foldEffects(probe);
  const field = probe.root.getObjectByName('四维碎片与共振辉光');
  update({ effect: 1 }, { solo: -1, time: 0, steady: true });
  const before = field.children.map(node => [...node.quaternion.toArray(), ...node.scale.toArray()]);
  update({ effect: 1 }, { solo: -1, time: 20, steady: true });
  const after = field.children.map(node => [...node.quaternion.toArray(), ...node.scale.toArray()]);
  assert.deepEqual(after, before);
});

test('交付：星空 JPEG 可烘焙，单 HTML 内联且小于 2 MB、无外部资源', async () => {
  const image = skyPlate(96, 64);
  assert.equal(image[0], 0xff);
  assert.equal(image[1], 0xd8);
  assert.equal(image[image.length - 2], 0xff);
  assert.equal(image[image.length - 1], 0xd9);
  const page = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal((page.match(/data:image\/jpeg;base64,/g) || []).length, 1, '天空板应且只应内联一次');
  assert.doesNotMatch(page, /src=["']SKY_PLATE["']/);
  assert.doesNotMatch(page, /(?:src|href)=["']https?:\/\/|url\(["']?https?:\/\//i);
  assert.ok((await stat(new URL('../index.html', import.meta.url))).size < 2 * 1024 * 1024);
});
