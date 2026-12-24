import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { Vector3 } from 'three';
import { KIND, paint } from '../src/components.mjs';
import { sunEffects } from '../src/effects.mjs';
import { orientationFor, pivotFor } from '../src/framing.mjs';
import { bounds, coldLightStages, createProbe } from '../src/model.mjs';
import { optics } from '../src/optics.mjs';

test('材质：铜壳四频氧化、反射光场、菲涅尔、结构化内衬与分材质断面齐全', () => {
  const finish = optics();
  const shader = finish.material().fragmentShader;
  for (const frequency of ['3.8', '11.', '34.', '97.']) {
    assert.ok(shader.includes(`noise(q * ${frequency})`), `缺少 ${frequency} 频率的表面噪声`);
  }
  for (const feature of ['weatheredCopper', 'lightField', 'reflect(', 'copperLining', 'sectionSurface', 'blade()']) {
    assert.ok(shader.includes(feature), `缺少 ${feature}`);
  }
  assert.doesNotMatch(shader, /float\s+hatch/, '断面不得退回斜线 hatch');
  assert.ok(paint.copper[3] > paint.plaster[3]);
  assert.equal(paint.copper[5], KIND.COPPER);
  assert.equal(paint.plaster[5], KIND.PLASTER);
  assert.ok(paint.iron[3] >= .8, '铁件应有足够金属反射率');
});

test('机位：六组部件 yaw/tilt 各自独立，旋转中心均为自身包围盒中心', () => {
  const rotations = new Set();
  for (let i = 0; i < 6; i++) {
    const q = orientationFor('whole', false, i);
    rotations.add([q.x, q.y, q.z, q.w].map(v => v.toFixed(6)).join(','));
    assert.ok(pivotFor(i).distanceTo(bounds()[i].getCenter(new Vector3())) < 1e-9);
  }
  assert.equal(rotations.size, 6);
});

test('冷光分层：内壁光带先亮，随后星孔透光，最后内壁与机构反光', () => {
  assert.deepEqual(coldLightStages(0), [0, 0, 0]);
  const early = coldLightStages(.2);
  assert.ok(early[0] > 0 && early[1] === 0 && early[2] === 0);
  const middle = coldLightStages(.55);
  assert.equal(middle[0], 1);
  assert.ok(middle[1] > 0 && middle[1] < 1 && middle[2] > 0 && middle[2] < middle[1]);
  assert.deepEqual(coldLightStages(1), [1, 1, 1]);
  const probe = createProbe();
  probe.pose({ effect: .55, steady: true });
  assert.deepEqual(probe.stages.value.toArray(), middle);
  assert.equal(probe.parts[3].userData.looks[0].uniforms.coldLight.value, .72);
  assert.equal(probe.parts[4].userData.looks[0].uniforms.coldLight.value, .9);
});

test('冷光分层：附加光效的强度与三个阶段一致，而非同时线性变亮', () => {
  const probe = createProbe();
  const update = sunEffects(probe);
  const strength = name => probe.root.getObjectByName(name).material.uniforms.strength.value;
  update({ effect: .2 }, { time: 1, steady: true });
  assert.ok(strength('cold-aura') > 0 && strength('lamp-glow') > 0);
  assert.equal(strength('star-beams'), 0);
  assert.equal(strength('sun-cone'), 0);
  update({ effect: .55 }, { time: 1, steady: true });
  assert.ok(strength('star-beams') > 0);
  assert.ok(strength('sun-cone') > 0);
  assert.ok(strength('lamp-glow') > strength('sun-cone'));
  update({ effect: 1 }, { time: 1, steady: true });
  assert.equal(strength('star-beams'), 1);
  assert.equal(strength('sun-cone'), 1);
});

test('交付：单 HTML 小于 2 MB，且无外部 http 资源', async () => {
  const file = new URL('../index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  assert.ok((await stat(file)).size < 2 * 1024 * 1024);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:\/\/|url\(["']?https?:\/\//i);
});
