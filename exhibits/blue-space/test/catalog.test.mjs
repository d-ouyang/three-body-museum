import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/catalog.mjs';
import { TRAVEL } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，标题顺序正确', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '箭形主舰体', '舰桥与深海加速舱', '生态循环舱', '两翼散热板', '聚变推进段', '通讯与探测阵列'
  ]);
});

test('部件目录：来源标签合法，档案文字齐全，外形类部件不标注为原著设定', () => {
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 30, `${part.title} 说明过短`);
    assert.ok(part.note.length > 8, `${part.title} 注记过短`);
  }
  for (const i of [0, 3]) {
    assert.notEqual(catalog[i].tag, '原著设定', `${catalog[i].title} 外形为推演`);
    assert.match(catalog[i].note, /推演/);
  }
});

test('拆解位移：每组部件都有三维位移向量，舰体不动，推进段向舰尾', () => {
  assert.equal(TRAVEL.length, 6);
  for (const t of TRAVEL) assert.equal(t.length, 3);
  assert.deepEqual(TRAVEL[0], [0, 0, 0]);
  assert.ok(TRAVEL[4][0] < 0);
  for (const i of [1, 2, 5]) assert.ok(TRAVEL[i][1] > 0.4, `${catalog[i].title} 应向上抬出`);
});
