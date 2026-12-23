import { readFileSync } from 'node:fs';

const template = readFileSync(new URL('./page.html', import.meta.url), 'utf8');

export const escape = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function fact({ icon = 'pin', label, value, unit, effect }, text) {
  const on = Boolean(text.effect?.defaultOn);
  const body = effect
    ? `<dd id="effect-state"><span${on ? ' style="color:var(--signal)"' : ''}>${escape(on ? text.effect.stateOn : text.effect.stateOff)}</span></dd>`
    : `<dd>${escape(value)}${unit ? ` <span>${escape(unit)}</span>` : ''}</dd>`;
  return `          <div><dt><svg class="icon"><use href="#i-${icon}"/></svg>${escape(label)}</dt>${body}</div>`;
}

// Fills shared/page.html from an exhibit's `text` configuration. `sky` is raw
// markup; every other value is escaped.
export function renderPage(text) {
  const defaultOn = Boolean(text.effect?.defaultOn);
  const values = {
    title: text.title,
    description: text.description,
    icon: text.icon,
    canvasWhole: text.canvas.whole,
    dossierLabel: text.dossier ?? `${text.name}档案`,
    eyebrow: text.eyebrow,
    name: text.name,
    english: text.english,
    archive: text.archive ?? text.name,
    directoryNote: text.directoryNote,
    partWord: text.partWord ?? '部件',
    effectLabel: text.effect.label,
    effectChecked: String(defaultOn),
    effectTip: defaultOn ? text.effect.tipOn : text.effect.tipOff,
    hintWhole: text.hint.whole,
    credit: text.about.credit
  };
  const raw = {
    nameAttrs: typeof text.name === 'string' && text.name.length >= 5 ? ' class="long"' : '',
    sky: text.sky ?? '<div id="sky" aria-hidden="true"></div>',
    facts: text.facts.map(item => fact(item, text)).join('\n'),
    about: text.about.paragraphs.map(p => `    <p>${escape(p)}</p>`).join('\n')
  };
  return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (key in raw) return raw[key];
    if (key in values && values[key] != null) return escape(values[key]);
    throw new Error(`页面模板缺少文案：${key}`);
  });
}
