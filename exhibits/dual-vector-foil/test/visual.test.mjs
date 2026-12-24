import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { LineSegments, Raycaster, Vector3 } from 'three';
import { boat, fieldShell, paint } from '../src/components.mjs';
import { foldEffects } from '../src/effects.mjs';
import { orientationFor, pivotFor, SOLO_VIEWS } from '../src/framing.mjs';
import { bounds, createProbe } from '../src/model.mjs';
import { optics } from '../src/optics.mjs';
import { skyPlate } from '../sky.mjs';

test('参考材质：反射光场、菲涅尔、窄高光、双频微结构与分层剖面齐全', () => {
  const finish = optics();
  const hull = finish.kit(true).fragmentShader;
  for (const feature of ['lightField', 'fresnel', 'spot(r, KEY, 145.)', 'vec3 lining', 'sectionSurface', 'float window', 'float contact']) {
    assert.ok(hull.includes(feature), `缺少 ${feature}`);
  }
  assert.match(finish.shell().fragmentShader, /interference/);
  assert.match(finish.shell().fragmentShader, /packets/);
  assert.match(finish.veil().fragmentShader, /stream/);
  assert.match(finish.plane().fragmentShader, /hullPalette/);
  assert.match(finish.foil().fragmentShader, /vec3\(\.94, \.965, 1\.\)/);
  assert.equal(new Set(Object.values(paint).map(p => p[5])).size, 6);
});

test('精细几何：太空艇超过两万顶点，力场膜与曲面分段满足近景观察', () => {
  const body = boat(), membrane = fieldShell();
  assert.ok(body.attributes.position.count > 20000);
  assert.ok(membrane.attributes.position.count > 6000);
  assert.ok(body.attributes.finish.array.some((value, i) => i % 3 === 2 && value === 4), '缺少舱内织物材质');
  body.dispose();
  membrane.dispose();
});

test('机位：五组部件拥有不同 yaw/tilt 与各自旋转中心', () => {
  assert.equal(SOLO_VIEWS.length, 5);
  assert.equal(new Set(SOLO_VIEWS.map(v => v.join(','))).size, 5);
  const rotations = new Set();
  for (let i = 0; i < 5; i++) {
    const q = orientationFor('whole', false, i);
    rotations.add(q.toArray().map(v => v.toFixed(6)).join(','));
    assert.ok(pivotFor(i).distanceTo(bounds()[i].getCenter(new Vector3())) < 1e-9);
  }
  assert.equal(rotations.size, 5);
});

test('降维联动：力场、触角和纸条随实际下沉深度衰减，溅痕同步扩大', () => {
  const probe = createProbe();
  probe.pose();
  const initial = {
    foil: probe.parts[0].userData.looks[0].uniforms.glow.value,
    field: probe.parts[1].userData.looks[1].uniforms.strength.value,
    tentacle: probe.parts[2].userData.looks[1].uniforms.strength.value,
    spill: probe.parts[4].userData.looks[0].uniforms.spill.value
  };
  probe.pose({ effect: 1, steady: true });
  assert.ok(probe.parts[0].userData.looks[0].uniforms.glow.value < initial.foil);
  assert.ok(probe.parts[1].userData.looks[1].uniforms.strength.value < initial.field);
  assert.ok(probe.parts[2].userData.looks[1].uniforms.strength.value < initial.tentacle);
  assert.ok(probe.parts[4].userData.looks[0].uniforms.spill.value > initial.spill);
  assert.equal(probe.parts[3].userData.looks[0].uniforms.effect.value, 1);
});

test('拆解引导：五组虚线只作覆盖层，不可拾取且不属于模型包围盒', () => {
  const probe = createProbe();
  const update = foldEffects(probe);
  const guide = probe.root.getObjectByName('拆解分离引导虚线');
  assert.ok(guide instanceof LineSegments);
  update({ effect: 0, spread: 1 }, { solo: -1, steady: true });
  assert.equal(guide.visible, true);
  assert.equal(guide.geometry.attributes.position.count, 10);
  const ray = new Raycaster(new Vector3(0, 2, 0), new Vector3(0, -1, 0));
  assert.equal(ray.intersectObject(guide).length, 0);
  update({ effect: 0, spread: 0 }, { solo: -1, steady: true });
  assert.equal(guide.visible, false);
});

test('交付：天空 JPEG 可烘焙，单 HTML 内联且小于 2 MB、无外部资源', async () => {
  const image = skyPlate(96, 60);
  assert.equal(image[0], 0xff);
  assert.equal(image[1], 0xd8);
  assert.equal(image[image.length - 2], 0xff);
  assert.equal(image[image.length - 1], 0xd9);
  const file = new URL('../index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  assert.equal((html.match(/data:image\/jpeg;base64,/g) ?? []).length, 1);
  assert.doesNotMatch(html, /src=["']SKY_PLATE["']/);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:\/\/|url\(["']?https?:\/\//i);
  assert.ok((await stat(file)).size < 2 * 1024 * 1024);
  const adapter = await readFile(new URL('../src/exhibit.mjs', import.meta.url), 'utf8');
  assert.ok(adapter.includes("['SKY','PLATE'].join('_')"));
});
