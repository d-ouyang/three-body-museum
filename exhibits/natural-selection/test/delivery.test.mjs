import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { skyPlate } from '../sky.mjs';

test('交付：单文件小于 2 MB，星空仅内联一次且无外部 src/href', async () => {
  const file = new URL('../index.html', import.meta.url);
  const html = await readFile(file, 'utf8');
  assert.ok((await stat(file)).size < 2 * 1024 * 1024);
  assert.equal((html.match(/data:image\/jpeg;base64,/g) ?? []).length, 1);
  assert.doesNotMatch(html, /(?:src|href)=["']https?:\/\//i);
  assert.ok(!html.includes('SKY_PLATE'));
  const adapter = await readFile(new URL('../src/exhibit.mjs', import.meta.url), 'utf8');
  assert.ok(adapter.includes("['SKY', 'PLATE'].join('_')"));
});

test('星空：离线烘焙器输出合法 JPEG，尺寸可配置', () => {
  const image = skyPlate(96, 60);
  assert.ok(image.length > 1000);
  assert.equal(image[0], 0xff);
  assert.equal(image[1], 0xd8);
});
