import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { cradle, innerShell, lamp, outerShell, pit, recorder } from '../src/components.mjs';
import { FLOOR, INNER, OUTER, PIT, ROLLER, STARS, rollerCentre } from '../src/layout.mjs';

function points(pieces) {
  const out = [];
  for (const { geometry, place } of pieces) {
    const p = geometry.getAttribute('position');
    for (let i = 0; i < p.count; i++) out.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(place));
  }
  return out;
}
const radii = vs => vs.map(v => v.length());

test('铜球：外壳是半径 1 的双层实心球壳，内壳嵌在其中且留出夹层', () => {
  const outer = radii(points(outerShell()));
  assert.ok(Math.max(...outer) < OUTER.r + 0.06);
  const inner = radii(points(innerShell()));
  assert.ok(Math.max(...inner) < OUTER.inner - 0.06, '内壳与传动轴钉不得碰到外壳内壁');
  assert.ok(Math.min(...inner) >= INNER.inner - 1e-6);
});

test('冷光源：完全位于两层球壳之间的夹层里，并贴在外壳内壁', () => {
  const r = radii(points(lamp()));
  assert.ok(Math.min(...r) > INNER.stud + 0.024, `光源伸入内壳传动轴钉的扫掠范围 r=${Math.min(...r).toFixed(3)}`);
  assert.ok(Math.max(...r) <= OUTER.r - 0.02, '光源的壁座不得穿出铜壳外表面');
});

test('记录员滑轮架：整体位于石膏内壳之内，滑轮贴近内壁，记录员处在球心附近', () => {
  const vs = points(recorder());
  const r = radii(vs);
  assert.ok(Math.max(...r) < INNER.inner, `滑轮架穿出内壳 r=${Math.max(...r).toFixed(3)}`);
  assert.ok(Math.max(...r) > INNER.inner - 0.04, '滑轮应贴近内壳内壁');
  const top = Math.max(...vs.map(v => v.y));
  assert.ok(top > 0.1 && top < 0.45, '记录员头部应在球心上方不远处');
});

test('齿轮托架：四只托球齿轮的轮缘与铜球相切，机架立在地台上', () => {
  for (const a of ROLLER.azimuths) {
    assert.ok(Math.abs(rollerCentre(a).length() - (OUTER.r + ROLLER.r)) < 1e-9);
  }
  const vs = points(cradle());
  assert.ok(Math.min(...vs.map(v => v.y)) >= FLOOR - 1e-6, '机架不应伸入地台以下');
  for (const v of vs) assert.ok(v.length() > OUTER.r - 0.02 || v.y < -0.7, '齿轮托架不得穿入铜球');
});

test('方坑：坑体位于地台以下，前壁剖开，人力转盘收在坑内', () => {
  const [ground, coals, turn] = pit();
  const vs = points([ground, coals]);
  assert.ok(Math.max(...vs.map(v => v.y)) <= FLOOR + 1e-6);
  assert.ok(Math.min(...vs.map(v => v.y)) >= PIT.bottom - PIT.floor - 1e-6);
  assert.ok(Math.max(...points([turn]).map(v => v.y)) <= -1.5, '竖轴只伸到冠状齿轮');
  for (const v of points([turn])) {
    if (v.y > FLOOR - PIT.slab) continue;
    assert.ok(Math.abs(v.x) < PIT.hole && v.z > -PIT.hole, '转盘与推盘人应在坑内');
  }
});

test('星孔：数量充足、互不重叠，并且都很小', () => {
  assert.ok(STARS.length >= 100);
  for (const star of STARS) assert.ok(star.size < 0.05);
  for (let i = 0; i < STARS.length; i++) {
    for (let j = i + 1; j < STARS.length; j++) assert.ok(STARS[i].dir.dot(STARS[j].dir) < 0.99);
  }
});
