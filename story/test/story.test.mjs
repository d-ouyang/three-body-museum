import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { loadFragments, merge } from '../src/merge.mjs';
import { compareNodes, validate } from '../src/schema.mjs';

const source = process.env.SANTI_SOURCE;
const lines = source && existsSync(source) ? readFileSync(source, 'utf8').split('\n') : undefined;
const fragments = loadFragments(new URL('../fragments/', import.meta.url));

const node = (over = {}) => ({
  id: 'sample', era: 'crisis', time: { label: '危机纪元3年', year: 3 }, title: '样例',
  summary: '这是一段用于测试的剧情概述，长度需要不少于四十个字，所以这里多写一些文字来凑足长度要求。',
  weight: 2, form: 'wallpaper', storylines: ['wallfacer'], characters: ['luo-ji'],
  source: { book: 2, chapter: '上部 面壁者', lines: [6200, 6300] }, quotes: [], ...over
});
const people = [{ id: 'luo-ji', name: '罗辑' }];

test('校验：合格节点没有问题', () => {
  assert.deepEqual(validate({ nodes: [node()], characters: people }), []);
});

test('校验：发现未定义人物、越界行号、过长原句', () => {
  const problems = validate({
    nodes: [node({
      characters: ['nobody'],
      source: { book: 1, chapter: 'x', lines: [6000, 6100] },
      quotes: [{ text: '长'.repeat(61), line: 6050 }]
    })],
    characters: people
  });
  assert.ok(problems.some(p => p.includes('人物未定义')));
  assert.ok(problems.some(p => p.includes('行号超出')));
  assert.ok(problems.some(p => p.includes('原句须为')));
});

test('排序：先纪元再年份，再按时刻', () => {
  const a = node({ id: 'a', era: 'deterrence', time: { label: '', year: 62, month: 11, day: 28, clock: '16:17:34' } });
  const b = node({ id: 'b', era: 'deterrence', time: { label: '', year: 62, month: 11, day: 28, clock: '16:00' } });
  const c = node({ id: 'c', era: 'crisis', time: { label: '', year: 208 } });
  assert.deepEqual([a, b, c].sort(compareNodes).map(n => n.id), ['c', 'b', 'a']);
});

test('数据：所有分片合并后通过校验' + (lines ? '（含原句逐字核对）' : ''), { skip: !fragments.length && '尚无分片' }, () => {
  const problems = validate(merge(fragments), lines);
  assert.deepEqual(problems, [], problems.slice(0, 30).join('\n'));
});
