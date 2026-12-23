import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../src/catalog.mjs';
import { text } from '../src/text.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '盖拉德水道与飞刃立柱', '船首与前货舱段', '上层建筑与驾驶台',
    '计算机中心', '中段船体与机舱', '船尾与舵桨'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.equal(part.travel.length, 2, `${part.title} 拆解位移应为 [x, y]`);
  }
});

test('推演标注：给出尺寸或布局的部件不冒充原著，版权说明注明非官方同人', () => {
  for (const part of catalog) {
    const claimsLayout = /米|布局|位置|层|间距/.test(part.detail + part.note);
    if (claimsLayout) {
      assert.ok(part.tag !== '原著设定' && part.note.includes('推演'), `${part.title} 的尺寸布局未标注推演`);
    }
  }
  assert.ok(text.about.credit.includes('非官方同人作品'));
  assert.ok(text.about.credit.includes('同人推演'));
});

test('文案克制：不出现渲染伤亡的字词', () => {
  const words = JSON.stringify({ catalog, text });
  for (const bad of ['血', '尸', '惨', '肢', '屠', '残骸', '死状']) {
    assert.ok(!words.includes(bad), `文案出现“${bad}”`);
  }
});

test('专属开关文案：古筝行动，航行中 / 切割完成', () => {
  const fx = text.effect;
  assert.equal(fx.label, '古筝行动');
  assert.equal(fx.stateOff, '航行中');
  assert.equal(fx.stateOn, '切割完成');
  assert.ok(fx.notifyOn && fx.notifyOff && fx.tipOn && fx.tipOff);
});
