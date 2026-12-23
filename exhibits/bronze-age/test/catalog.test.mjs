import test from 'node:test';
import assert from 'node:assert/strict';
import exhibit from '../src/exhibit.mjs';
import { catalog } from '../src/catalog.mjs';
import { TRAVEL } from '../src/layout.mjs';

test('部件目录：6 组舱段，编号 01–06 依次排列，标题顺序正确', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '多棱柱主舰体', '舰首装甲与武器舱', '侧舷生态舱段', '舰尾广场与舷窗', '聚变星际引擎', '超远程通信系统'
  ]);
});

test('部件目录：来源标签合法，档案文字齐全，注记说明推演部分', () => {
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40, `${part.title} 说明过短`);
    assert.ok(part.note.length > 15, `${part.title} 注记过短`);
    assert.match(part.note, /推演/, `${part.title} 注记应说明哪些是推演`);
  }
});

test('部件目录：不把尺寸当作原著事实，引用原句不超过短句', () => {
  for (const part of catalog) {
    const words = part.detail + part.note;
    assert.ok(!/\d\s*(米|公里|千米|m\b|km\b)/.test(words), `${part.title} 出现了尺寸数字`);
    for (const [, quote] of words.matchAll(/“([^”]*)”/g)) assert.ok(quote.length <= 16, `${part.title} 引文过长：${quote}`);
  }
});

test('文案：标题、开关与观测说明齐全，声明非官方同人作品并区分原著与推演', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(text[key], `缺少 ${key}`);
  }
  assert.equal(text.name, '青铜时代号');
  assert.equal(text.effect.label, '归航');
  for (const key of ['tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) assert.ok(text.effect[key], `开关缺少 ${key}`);
  assert.equal(text.facts.filter(f => f.effect).length, 1);
  assert.equal(text.about.paragraphs.length, 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /刘慈欣/);
  for (const fact of text.facts) assert.ok(!/米|公里/.test(`${fact.value ?? ''}${fact.unit ?? ''}`), '事实条目不应给出尺寸');
});

test('拆解位移：舰体不动，舰首向前，广场与引擎向舰尾，通信天线向上', () => {
  assert.equal(TRAVEL.length, 6);
  for (const t of TRAVEL) assert.equal(t.length, 3);
  assert.deepEqual(TRAVEL[0], [0, 0, 0]);
  assert.ok(TRAVEL[1][0] > 0.5);
  assert.ok(TRAVEL[3][0] < 0 && TRAVEL[3][1] < -0.5);
  assert.ok(TRAVEL[4][0] < -0.8);
  assert.ok(TRAVEL[5][1] > 0.5);
});
