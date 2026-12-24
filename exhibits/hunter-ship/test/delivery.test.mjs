import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { skyPlate } from '../sky.mjs';

test('交付：单 HTML 内联烘焙星空，小于 2 MB 且无外部资源', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(Buffer.byteLength(html) < 2 * 1024 * 1024);
  assert.doesNotMatch(html, /(?:src|href)="https?:/);
  assert.match(html, /id="sky"[^>]+src="data:image\/jpeg;base64,/);
  assert.doesNotMatch(html, /src="SKY_PLATE"/);
});

test('天空板：确定性程序化 JPEG 可独立烘焙', () => {
  const a = skyPlate(160, 100), b = skyPlate(160, 100);
  assert.ok(a.length > 1000);
  assert.equal(a[0], 0xff);
  assert.equal(a[1], 0xd8);
  assert.ok(a.equals(b));
});
