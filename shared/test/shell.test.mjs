import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group, Quaternion, Vector3 } from 'three';
import { fitBoxes } from '../framing.mjs';
import { renderPage } from '../page.mjs';
import { assertFramed, assertRoundTrip } from '../testing.mjs';

const text = {
  title: '测试展品｜三体档案', description: '描述 <b>', icon: 'data:image/svg+xml,x',
  eyebrow: '眉题', name: '名称', english: 'NAME',
  facts: [{ icon: 'length', label: '长度', value: '100', unit: 'm' }, { icon: 'wave', label: '状态', effect: true }],
  directoryNote: '含推演', partWord: '舱段',
  canvas: { whole: '整体', inside: '内部' }, hint: { whole: '点击拆解', inside: '点击查看' },
  effect: { label: '开关', tipOff: '开启', tipOn: '关闭', stateOff: '待命', stateOn: '运行', notifyOn: '开', notifyOff: '关' },
  about: { paragraphs: ['第一段', '第二段'], credit: '同人作品' }
};

test('页面模板：文案全部填入并转义，没有遗留占位符', () => {
  const page = renderPage(text);
  assert.ok(!page.includes('{{'));
  assert.ok(page.includes('<title>测试展品｜三体档案</title>'));
  assert.ok(page.includes('描述 &lt;b&gt;'));
  assert.ok(page.includes('<dd id="effect-state"><span>待命</span></dd>'));
  assert.ok(page.includes('100 <span>m</span>'));
  assert.ok(page.includes('舱段目录'));
  assert.ok(page.includes('<p>第二段</p>'));
  assert.ok(page.includes('<div id="sky" aria-hidden="true"></div>'));
});

test('页面模板：缺少必填文案时报错', () => {
  assert.throws(() => renderPage({ ...text, name: undefined }), /name/);
});

test('取景：fitBoxes 让所有角点落在区域内并居中', () => {
  const area = { left: 100, right: 700, top: 50, bottom: 450 };
  const box = new Box3(new Vector3(-2, -1, -1), new Vector3(2, 1, 1));
  const { scale, cx, cy } = fitBoxes(area, [box], new Quaternion(), new Vector3(), 1);
  assert.equal(scale, 150);
  assert.equal(cx, 400);
  assert.equal(cy, 250);
});

test('测试工具：assertFramed 能发现越界', () => {
  const box = new Box3(new Vector3(-1, -1, -1), new Vector3(1, 1, 1));
  const good = (area, mode, tall, solo, q = new Quaternion()) => fitBoxes(area, [box], q);
  assertFramed(good, () => [box]);
  const bad = (...args) => ({ ...good(...args), scale: good(...args).scale * 2 });
  assert.throws(() => assertFramed(bad, () => [box]), /越界/);
});

test('测试工具：assertRoundTrip 能发现拆合漂移', () => {
  const make = drift => () => {
    const root = new Group(), part = new Group();
    root.add(part);
    let k = 0;
    return { root, parts: [part], pose: ({ spread = 0 }) => { part.position.y = spread + (drift ? (k += 0.01) : 0); } };
  };
  assertRoundTrip(make(false));
  assert.throws(() => assertRoundTrip(make(true)), /漂移/);
});

test('页面模板：支持默认开启的专属开关与长标题标记', () => {
  const page = renderPage({
    ...text,
    name: '自然选择号',
    effect: { ...text.effect, defaultOn: true }
  });
  assert.ok(page.includes('<h1 class="long">自然选择号</h1>'));
  assert.ok(page.includes('aria-checked="true"'));
  assert.ok(page.includes('data-tip="关闭"'));
  assert.ok(page.includes('<dd id="effect-state"><span style="color:var(--signal)">运行</span></dd>'));
});

test('测试工具：assertRoundTrip 能发现可见性未复原', () => {
  const bad = () => {
    const root = new Group(), part = new Group(), fx = new Group();
    fx.visible = false;
    root.add(part, fx);
    return { root, parts: [part], pose: ({ effect = 0 }) => { if (effect > 0) fx.visible = true; } };
  };
  assert.throws(() => assertRoundTrip(bad), /可见性/);
});
