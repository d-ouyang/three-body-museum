import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { paint } from '../src/kit.mjs';
import { createProbe } from '../src/model.mjs';
import { skyPlate } from '../sky.mjs';

test('材质：至少四种角色，反射向量光场、菲涅尔与窄高光进入同一渲染链', () => {
  assert.ok(new Set(Object.values(paint).map(p => p[5])).size >= 7);
  assert.ok(new Set(Object.values(paint).map(p => p[3])).size >= 5);
  const probe = createProbe();
  const shader = probe.parts[1].children[0].material.fragmentShader;
  for (const feature of ['lightField', 'reflect(', 'fresnel', '620.', 'lining', 'sectionSurface', 'filament']) {
    assert.ok(shader.includes(feature), `缺少 ${feature}`);
  }
  const glass = probe.parts[0].children[1].material;
  assert.ok(glass.transparent && !glass.depthWrite && glass.isShaderMaterial);
  assert.ok(glass.fragmentShader.includes('frost * .14'));
});

test('交付：天幕可确定性离线烘焙，构建缓存并只内联一份 JPEG', async () => {
  const a = skyPlate(96, 64), b = skyPlate(96, 64);
  assert.ok(a.equals(b));
  assert.equal(a[0], 0xff);
  assert.equal(a[1], 0xd8);
  const adapter = await readFile(new URL('../src/exhibit.mjs', import.meta.url), 'utf8');
  assert.ok(adapter.includes("['SKY', 'PLATE'].join('_')"));
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal((html.match(/data:image\/jpeg;base64,/g) ?? []).length, 1);
});

test('交付：单 HTML 小于 2 MB，无外部 http/https 资源', async () => {
  const file = new URL('../index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  assert.ok((await stat(file)).size < 2 * 1024 * 1024);
  assert.ok(!/(?:src|href)=["']https?:/i.test(html));
  assert.ok(html.includes('id="sky"'));
});
