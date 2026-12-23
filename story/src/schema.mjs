import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ERAS = [
  { id: 'magic', name: '魔法时代' },
  { id: 'golden', name: '黄金岁月' },
  { id: 'crisis', name: '危机纪元' },
  { id: 'deterrence', name: '威慑纪元' },
  { id: 'post-deterrence', name: '威慑后' },
  { id: 'broadcast', name: '广播纪元' },
  { id: 'bunker', name: '掩体纪元' },
  { id: 'galaxy', name: '银河纪元' },
  { id: 'black-domain', name: 'DX3906星系黑域纪元' },
  { id: 'universe-647', name: '647号宇宙时间线' },
  { id: 'beyond', name: '时间之外' }
];

export const STORYLINES = [
  { id: 'red-coast', name: '叶文洁与红岸' },
  { id: 'present', name: '汪淼与史强' },
  { id: 'game', name: '三体游戏' },
  { id: 'trisolaris', name: '三体世界' },
  { id: 'eto', name: '地球三体组织' },
  { id: 'wallfacer', name: '面壁计划与罗辑' },
  { id: 'fleet', name: '太空军与舰队' },
  { id: 'staircase', name: '阶梯计划与云天明' },
  { id: 'cheng-xin', name: '程心' },
  { id: 'deterrence', name: '威慑与执剑人' },
  { id: 'starships', name: '星舰远航' },
  { id: 'bunker', name: '掩体世界与光速' },
  { id: 'cosmos', name: '宇宙与高维' }
];

export const BOOKS = [
  { book: 1, name: '三体', lines: [1, 5852] },
  { book: 2, name: '黑暗森林', lines: [5853, 16021] },
  { book: 3, name: '死神永生', lines: [16022, 26435] }
];

export const FORMS = ['3d', 'wallpaper', 'both'];

const exhibitsDir = new URL('../../exhibits/', import.meta.url);
export const EXHIBITS = existsSync(exhibitsDir)
  ? readdirSync(fileURLToPath(exhibitsDir), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)
  : [];

export const MAX_QUOTES = 2;
export const MAX_QUOTE_LENGTH = 60;

const eraIndex = Object.fromEntries(ERAS.map((era, i) => [era.id, i]));
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Chronological key: era first, then year within the era (AD for magic/golden),
// then month/day/clock, then seq as an explicit tie-breaker.
export function sortKey(node) {
  const t = node.time ?? {};
  const [h = 0, m = 0, s = 0] = (t.clock ?? '').split(':').map(Number);
  return [eraIndex[node.era] ?? 99, t.year ?? 0, t.month ?? 0, t.day ?? 0, h * 3600 + m * 60 + s, node.seq ?? 0];
}

export function compareNodes(a, b) {
  const ka = sortKey(a), kb = sortKey(b);
  for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
  return (a.source?.lines?.[0] ?? 0) - (b.source?.lines?.[0] ?? 0);
}

// Returns a list of human-readable problems; empty means valid.
// sourceLines: optional array of the novel's lines (1-based via index + 1).
export function validate({ nodes = [], characters = [], relations = [] }, sourceLines) {
  const problems = [];
  const fail = (where, message) => problems.push(`${where}：${message}`);
  const nodeIds = new Set(), charIds = new Set(characters.map(c => c.id));
  const storylines = new Set(STORYLINES.map(s => s.id));

  for (const c of characters) {
    if (!idPattern.test(c.id ?? '')) fail(`人物 ${c.id}`, 'id 须为小写短横线格式');
    if (!c.name) fail(`人物 ${c.id}`, '缺少 name');
    for (const span of c.hibernations ?? []) {
      if (!eraIndex.hasOwnProperty(span.from?.era) || !eraIndex.hasOwnProperty(span.to?.era)) fail(`人物 ${c.id}`, '冬眠区间纪元无效');
    }
  }

  for (const n of nodes) {
    const where = `节点 ${n.id}`;
    if (!idPattern.test(n.id ?? '')) fail(where, 'id 须为小写短横线格式');
    if (nodeIds.has(n.id)) fail(where, 'id 重复');
    nodeIds.add(n.id);
    if (!(n.era in eraIndex)) fail(where, `纪元无效 ${n.era}`);
    if (!n.time?.label) fail(where, '缺少 time.label');
    if (n.time?.year != null && typeof n.time.year !== 'number') fail(where, 'time.year 须为数字');
    if (!n.title || n.title.length > 24) fail(where, '标题缺失或超过 24 字');
    if (!n.summary || n.summary.length < 40 || n.summary.length > 260) fail(where, '概述须为 40–260 字');
    if (![1, 2, 3].includes(n.weight)) fail(where, 'weight 须为 1、2 或 3');
    if (!FORMS.includes(n.form)) fail(where, `form 须为 ${FORMS.join('/')}`);
    if (!n.storylines?.length) fail(where, '缺少叙事线');
    for (const s of n.storylines ?? []) if (!storylines.has(s)) fail(where, `叙事线无效 ${s}`);
    for (const c of n.characters ?? []) if (!charIds.has(c)) fail(where, `人物未定义 ${c}`);
    for (const e of n.exhibits ?? []) if (EXHIBITS.length && !EXHIBITS.includes(e)) fail(where, `展品不存在 ${e}`);
    const src = n.source ?? {};
    const book = BOOKS.find(b => b.book === src.book);
    if (!book) fail(where, '缺少 source.book');
    if (!src.chapter) fail(where, '缺少 source.chapter');
    const [start, end] = src.lines ?? [];
    if (!(start <= end)) fail(where, 'source.lines 无效');
    else if (book && (start < book.lines[0] || end > book.lines[1])) fail(where, `行号超出《${book.name}》范围`);
    const quotes = n.quotes ?? [];
    if (quotes.length > MAX_QUOTES) fail(where, `原句最多 ${MAX_QUOTES} 条`);
    for (const q of quotes) {
      if (!q.text || q.text.length > MAX_QUOTE_LENGTH) fail(where, `原句须为 1–${MAX_QUOTE_LENGTH} 字`);
      if (!(q.line >= start && q.line <= end)) fail(where, `原句行号 ${q.line} 不在 source.lines 内`);
      if (sourceLines && q.text && !(sourceLines[q.line - 1] ?? '').includes(q.text)) fail(where, `原句与第 ${q.line} 行原文不一致：${q.text}`);
    }
  }

  for (const r of relations) {
    const where = `关系 ${r.a}—${r.b}`;
    if (!charIds.has(r.a) || !charIds.has(r.b)) fail(where, '人物未定义');
    if (!r.type || !r.label) fail(where, '缺少 type 或 label');
    if (r.since?.node && !nodeIds.has(r.since.node)) fail(where, `起始节点不存在 ${r.since.node}`);
    if (r.until?.node && !nodeIds.has(r.until.node)) fail(where, `结束节点不存在 ${r.until.node}`);
  }
  return problems;
}
