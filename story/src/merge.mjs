import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareNodes } from './schema.mjs';

const union = (a = [], b = []) => [...new Set([...a, ...b])];

// Characters appearing in several fragments are merged by id: scalar fields
// keep the first value seen, list fields are unioned.
function mergeCharacters(list) {
  const byId = new Map();
  for (const c of list) {
    const prev = byId.get(c.id);
    if (!prev) { byId.set(c.id, { ...c }); continue; }
    for (const [key, value] of Object.entries(c)) {
      if (Array.isArray(value)) {
        prev[key] = key === 'hibernations'
          ? [...(prev[key] ?? []), ...value.filter(v => !(prev[key] ?? []).some(p => JSON.stringify(p) === JSON.stringify(v)))]
          : union(prev[key], value);
      } else if (prev[key] == null) prev[key] = value;
    }
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id));
}

function mergeRelations(list) {
  const seen = new Map();
  for (const r of list) {
    const [a, b] = [r.a, r.b].sort();
    const key = `${a}|${b}|${r.type}`;
    if (!seen.has(key)) seen.set(key, r);
  }
  return [...seen.values()];
}

export function loadFragments(dir) {
  const base = dir instanceof URL ? fileURLToPath(dir) : dir;
  return readdirSync(base).filter(f => f.endsWith('.json')).sort()
    .map(f => ({ file: f, ...JSON.parse(readFileSync(join(base, f), 'utf8')) }));
}

export function merge(fragments) {
  return {
    nodes: fragments.flatMap(f => f.nodes ?? []).sort(compareNodes),
    characters: mergeCharacters(fragments.flatMap(f => f.characters ?? [])),
    relations: mergeRelations(fragments.flatMap(f => f.relations ?? []))
  };
}
