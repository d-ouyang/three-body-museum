import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadFragments, merge } from './src/merge.mjs';
import { ERAS, STORYLINES, validate } from './src/schema.mjs';

const here = new URL('.', import.meta.url);
const fragments = loadFragments(new URL('fragments/', here));
const data = merge(fragments);
const source = process.env.SANTI_SOURCE;
const lines = source && existsSync(source) ? readFileSync(source, 'utf8').split('\n') : undefined;
const problems = validate(data, lines);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
mkdirSync(new URL('data/', here), { recursive: true });
const write = (name, value) => writeFileSync(new URL(`data/${name}`, here), JSON.stringify(value, null, 2) + '\n');
write('timeline.json', { eras: ERAS, storylines: STORYLINES, nodes: data.nodes });
write('characters.json', data.characters);
write('relations.json', data.relations);
console.log(`时间线 ${data.nodes.length} 个节点 · 人物 ${data.characters.length} · 关系 ${data.relations.length}${lines ? ' · 原句已核对' : ''}`);
