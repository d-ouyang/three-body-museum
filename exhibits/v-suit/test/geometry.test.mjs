import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { SENSOR, VISOR, gloves, helmet, legs, stand, torso } from '../src/components.mjs';
import { ARM, DEPTH, FLOOR, HEAD, HELMET, SUIT, TORSO, radiusAt } from '../src/layout.mjs';
import { bounds } from '../src/model.mjs';

const kinds = geometry => {
  const finish = geometry.attributes.finish;
  return Array.from({ length: finish.count }, (_, i) => Math.round(finish.getZ(i)));
};

test('造型：人台站在展台上，靴底贴地，头盔罩在颈部托架之上且不与上衣领口相交', () => {
  const all = bounds();
  assert.ok(Math.abs(all[4].min.y - FLOOR) < 1e-6, '靴底应落在展台面上');
  assert.ok(all[0].min.y > all[1].max.y, '头盔下沿应高于上衣领口');
  assert.ok(all[0].min.y < HEAD.y && all[0].max.y > HEAD.y);
  assert.ok(all[5].max.y < all[0].max.y, '人台托架不应顶出头盔');
});

test('造型：人台躯干完整包在感应服内层之内', () => {
  const mannequin = [[0.16, -0.24], [0.175, -0.05], [0.172, 0.08], [0.182, 0.22], [0.195, 0.36], [0.19, 0.43], [0.16, 0.49], [0.1, 0.54], [0.045, 0.57]];
  for (const [r, y] of mannequin) {
    if (y < TORSO[0][1]) continue;
    assert.ok(r < radiusAt(TORSO, y) - SUIT, `y=${y} 处人台穿出上衣`);
    assert.ok(r * 0.62 < (radiusAt(TORSO, y) - SUIT) * DEPTH, `y=${y} 处人台前后穿出上衣`);
  }
});

test('造型：全视角面罩环绕超过半圈，内外两层都是显示材质', () => {
  assert.ok(HELMET.wrap * 2 > Math.PI, '面罩应环绕超过 180°');
  const geometry = helmet();
  const k = kinds(geometry);
  const pos = geometry.attributes.position;
  const visor = k.map((kind, i) => kind === VISOR ? i : -1).filter(i => i >= 0);
  assert.ok(visor.length > 500);
  const radii = visor.map(i => new Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).sub(HEAD).length());
  assert.ok(Math.min(...radii) < HELMET.a * HELMET.inner, '应有一层位于头壳内侧的显示层');
  assert.ok(Math.max(...radii) > HELMET.c, '外侧面罩应凸出头壳');
});

test('造型：躯干、袖管、手套与护腿上都布有感应点，点亮顺序从胸口向四肢递增', () => {
  const order = geometry => {
    const k = kinds(geometry), seq = geometry.attributes.order;
    const values = k.map((kind, i) => kind === SENSOR ? seq.getX(i) : null).filter(v => v !== null);
    return values;
  };
  const chest = order(torso()), hands = order(gloves()), feet = order(legs());
  assert.ok(chest.length > 0 && hands.length > 0 && feet.length > 0);
  for (const v of [...chest, ...hands, ...feet]) assert.ok(v >= 0 && v <= 1);
  const mean = list => list.reduce((a, b) => a + b, 0) / list.length;
  assert.ok(mean(chest) < mean(hands) && mean(hands) < mean(feet), '感应点应自胸口向手、再向脚依次点亮');
});

test('造型：袖管从肩部延伸到腕口，手套接在袖口下方', () => {
  const g = gloves();
  g.computeBoundingBox();
  assert.ok(g.boundingBox.max.y < ARM.shoulder[1]);
  assert.ok(g.boundingBox.max.y > ARM.wrist[1] - 0.06);
  const s = stand();
  s.computeBoundingBox();
  assert.ok(s.boundingBox.min.y < FLOOR, '展台应位于地面以下');
});
