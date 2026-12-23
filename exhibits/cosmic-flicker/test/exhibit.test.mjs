import test from 'node:test';
import assert from 'node:assert/strict';
import { Mesh, Raycaster, Scene, Vector3 } from 'three';
import exhibit from '../src/exhibit.mjs';
import { createProbe } from '../src/model.mjs';
import { LOW, MESSAGE, PATTERN, STEADY, pulseAt } from '../src/morse.mjs';

test('文案：页面与运行时文案齐全，标注推演并声明非官方同人作品', () => {
  const { text } = exhibit;
  for (const key of ['title', 'description', 'icon', 'eyebrow', 'name', 'english', 'archive', 'directoryNote', 'partWord']) {
    assert.ok(typeof text[key] === 'string' && text[key].length > 0, `缺少 ${key}`);
  }
  for (const key of ['label', 'tipOff', 'tipOn', 'stateOff', 'stateOn', 'notifyOn', 'notifyOff']) {
    assert.ok(text.effect[key]?.length > 0, `缺少 effect.${key}`);
  }
  assert.equal(text.effect.label, '宇宙闪烁');
  assert.ok(text.canvas.whole && text.canvas.inside && text.hint.whole && text.hint.inside);
  assert.equal(text.facts.length, 4);
  assert.equal(text.facts.filter(fact => fact.effect).length, 1);
  assert.ok(text.about.paragraphs.length >= 2);
  assert.match(text.about.credit, /非官方同人作品/);
  assert.match(text.about.credit, /同人推演/);
  assert.match(text.about.credit, /密云/);
  assert.match(text.about.credit, /莫尔斯/);
  assert.ok(text.icon.startsWith('data:image/svg+xml'));
});

test('文案：原文引用保持简短，不大段照搬', () => {
  const all = [exhibit.text.about.credit, ...exhibit.text.about.paragraphs, ...exhibit.catalog.flatMap(p => [p.detail, p.note])].join('');
  for (const quote of all.match(/“[^”]*”/g) ?? []) assert.ok(quote.length <= 20, `引文过长：${quote}`);
});

test('适配器：接口齐全，外部标注指向眼镜与大天线，锚点覆盖 6 组部件', () => {
  for (const key of ['text', 'catalog', 'createProbe', 'frame', 'anchors', 'effects', 'sound']) assert.ok(exhibit[key], key);
  assert.deepEqual(exhibit.anchors.exterior.map(e => e.id), [0, 3]);
  for (let i = 0; i < 6; i++) assert.ok(exhibit.anchors.part(i, null, {}) instanceof Vector3, `${i} 号锚点缺失`);
  assert.equal(exhibit.sound.chime.length, 6);
});

test('编号标注：被剖切掉的锚点返回 null；镜片剖掉后 02 号改指喇叭天线', () => {
  const at50 = [0, 1, 2, 3, 4, 5].map(i => exhibit.anchors.part(i, null, { slice: 0.5 }));
  assert.ok(at50.every(Boolean), '剖切 50% 时 6 个编号都应可见');
  assert.ok(at50[1].z < exhibit.anchors.part(1, null, { slice: 0 }).z, '02 号应改指剖面后方的喇叭');
  const at80 = [0, 1, 2, 3, 4, 5].filter(i => exhibit.anchors.part(i, null, { slice: 0.8 }));
  assert.deepEqual(at80, [3], '剖到 80% 时只剩最远的大天线');
});

function effectMeshes(probe) {
  const list = [];
  probe.root.traverse(node => { if (node.isMesh && node.userData.index === undefined) list.push(node); });
  return list;
}

function sweep(probe) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(), direction = new Vector3(0.2, -0.4, -1).normalize();
  const found = [];
  for (let x = -2.2; x <= 2.2; x += 0.06) {
    for (let y = -0.8; y <= 2; y += 0.06) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.push(probe.pick(ray));
    }
  }
  return found;
}

test('宇宙闪烁：天幕与镜片光晕不可拾取，开启后拾取结果与未开启时一致', () => {
  const plain = createProbe();
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const extra = effectMeshes(probe);
  assert.equal(extra.length, 3, '应创建天幕和两片镜片光晕');
  for (const mesh of extra) assert.notEqual(mesh.raycast, Mesh.prototype.raycast, '特效网格必须不可拾取');
  for (const state of [{ effect: 1 }, { effect: 1, spread: 1 }, { effect: 1, slice: 0.5 }]) {
    plain.pose(state);
    probe.pose(state);
    update(state, { solo: -1, time: 2, steady: false });
    assert.deepEqual(sweep(probe), sweep(plain));
  }
});

test('宇宙闪烁：开启时天幕与光晕出现；单件只在镜片模块显示光晕；剖掉镜片后光晕熄灭', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const visible = () => effectMeshes(probe).filter(mesh => mesh.visible).length;
  update({ effect: 0 }, { solo: -1, time: 0 });
  assert.equal(visible(), 0);
  update({ effect: 1 }, { solo: -1, time: 0 });
  assert.equal(visible(), 3);
  update({ effect: 1 }, { solo: 1, time: 0 });
  assert.equal(visible(), 2, '单件查看镜片模块时只显示镜片光晕');
  update({ effect: 1 }, { solo: 3, time: 0 });
  assert.equal(visible(), 0);
  probe.pose({ effect: 1, slice: 0.5 });
  update({ effect: 1, slice: 0.5 }, { solo: -1, time: 0 });
  assert.equal(visible(), 1, '镜片被剖掉后只剩天幕');
});

test('宇宙闪烁：明暗节奏是倒计时的莫尔斯电码，减少动态效果时恒定', () => {
  assert.deepEqual(MESSAGE, ['1108', '21', '37']);
  const marks = MESSAGE.join('').split('').length * 5;
  assert.equal(PATTERN.marks.length, marks, '每个数字五个点划');
  const [a, b] = PATTERN.marks[0];
  assert.equal(pulseAt((a + b) / 2), 1);
  assert.equal(pulseAt(0.1), LOW);
  const values = new Set(Array.from({ length: 200 }, (_, k) => pulseAt(k * 0.07, true)));
  assert.deepEqual([...values], [STEADY]);
});

test('宇宙闪烁：减少动态效果时画面不随时间变化', () => {
  const probe = createProbe();
  const update = exhibit.effects(probe, new Scene());
  const capture = () => {
    probe.root.updateMatrixWorld(true);
    const values = [];
    probe.root.traverse(node => {
      if (node.isMesh) {
        const u = node.material.uniforms;
        values.push(node.visible, ...node.matrixWorld.elements, ...Object.values(u).map(x => x.value));
      }
    });
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  const a = capture();
  probe.pose({ effect: 1, time: 7.3, steady: true });
  update({ effect: 1 }, { solo: -1, time: 7.3, steady: true });
  assert.deepEqual(capture(), a);
});
