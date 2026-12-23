import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  bowSection, canalProps, computerCenter, midSection, section, sternSection, superstructure,
  terrain, waterCap, waterSurface
} from '../src/components.mjs';
import {
  BLOCK, CANAL, COMPUTER, HULL, PILLAR, SEGMENTS, SUPER, deckAt, filamentHeights, heightAt,
  hullBottom, hullHalfWidth
} from '../src/layout.mjs';

function points(geometry) {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}
const ship = () => [bowSection(), superstructure(), computerCenter(), midSection(), sternSection()].flatMap(points);
const top = vs => Math.max(...vs.map(v => v.y));

test('运河：展台块封闭，河床低于水面，两岸平台高出水面', () => {
  for (const v of points(terrain())) {
    assert.ok(v.x >= BLOCK.xMin - 1e-6 && v.x <= BLOCK.xMax + 1e-6, `x 越界 ${v.x}`);
    assert.ok(v.z >= BLOCK.zMin - 1e-6 && v.z <= BLOCK.zMax + 1e-6, `z 越界 ${v.z}`);
    assert.ok(v.y >= BLOCK.bottom - 1e-6 && v.y <= 0.4, `y 越界 ${v.y}`);
  }
  assert.ok(heightAt(0, 0) < -0.2);
  assert.ok(heightAt(0, CANAL.water) > 0 && heightAt(0, -CANAL.water) > 0, '水面边缘应被岸坡遮住');
  assert.ok(heightAt(0, CANAL.water - 0.06) < 0, '水面内侧应为水域');
  for (const v of points(waterSurface())) assert.ok(v.y <= 1e-6 && Math.abs(v.z) <= CANAL.water + 1e-6);
});

test('船在水道中：型宽小于水面宽的一半，船底高于河床，水下船体不碰岸坡', () => {
  const hull = [bowSection(), midSection(), sternSection()].flatMap(points);
  const beam = 2 * Math.max(...hull.filter(v => v.y < deckAt(v.x) + 1e-6).map(v => Math.abs(v.z)));
  assert.ok(beam < CANAL.water, `型宽 ${beam.toFixed(3)} 应小于水面宽一半 ${CANAL.water}`);
  const vs = ship();
  const lowest = Math.min(...vs.map(v => v.y));
  assert.ok(lowest > CANAL.bed + 0.03, `船底 ${lowest.toFixed(3)} 应高于河床 ${CANAL.bed}`);
  for (const v of vs) if (v.y < 0) assert.ok(heightAt(v.x, v.z) < v.y, `水下船体碰到岸坡 (${v.x.toFixed(2)}, ${v.z.toFixed(2)})`);
});

test('船体分段：三段船壳各自落在分段范围内并首尾相接', () => {
  for (const [name, build, [x0, x1]] of [['船首段', bowSection, SEGMENTS.bow], ['中段', midSection, SEGMENTS.mid], ['船尾段', sternSection, SEGMENTS.stern]]) {
    const xs = points(build()).map(v => v.x);
    assert.ok(Math.min(...xs) >= x0 - 0.04 && Math.max(...xs) <= x1 + 1e-6, `${name}越出分段 [${x0}, ${x1}]`);
  }
  assert.equal(SEGMENTS.stern[1], SEGMENTS.mid[0]);
  assert.equal(SEGMENTS.mid[1], SEGMENTS.bow[0]);
  assert.equal(SEGMENTS.stern[0], HULL.stern);
  assert.equal(SEGMENTS.bow[1], HULL.bow);
});

test('立柱：两岸各一根，立在岸上，顶部高于船上最高点', () => {
  const props = points(canalProps());
  const highest = top(ship());
  for (const side of [1, -1]) {
    const pillar = props.filter(v => Math.abs(v.x - PILLAR.x) < 0.06 && Math.abs(v.z - side * PILLAR.z) < 0.06);
    assert.ok(pillar.length > 0, `${side > 0 ? '近岸' : '远岸'}缺少立柱`);
    assert.ok(top(pillar) > highest, `立柱顶 ${top(pillar).toFixed(3)} 应高于船上最高点 ${highest.toFixed(3)}`);
    assert.ok(side * PILLAR.z > CANAL.water || -side * PILLAR.z > CANAL.water);
    assert.ok(heightAt(PILLAR.x, side * PILLAR.z) > 0, '立柱应立在高出水面的岸上');
  }
  assert.ok(PILLAR.x < HULL.stern, '立柱应在船尾之后：巨轮刚刚驶过');
});

test('飞刃：细丝等间距，最低一根接近水面，最高一根高于船上最高点', () => {
  const gaps = filamentHeights.slice(1).map((h, i) => h - filamentHeights[i]);
  for (const g of gaps) assert.ok(Math.abs(g - gaps[0]) < 1e-9, '细丝间距应相等');
  assert.ok(filamentHeights[0] > 0 && filamentHeights[0] < 0.1, '最低一根应接近水面');
  assert.ok(filamentHeights.at(-1) > top(ship()), '最高一根应高于船上最高点');
  assert.ok(filamentHeights.at(-1) < PILLAR.top, '细丝应挂在立柱上');
});

test('计算机中心：全部顶点在主甲板之下、船壳之内', () => {
  const room = points(computerCenter());
  for (const v of room) {
    assert.ok(v.y < deckAt(v.x) - 0.01, `高出甲板: (${v.x.toFixed(3)}, ${v.y.toFixed(3)})`);
    assert.ok(Math.abs(v.z) < hullHalfWidth(v.x, v.y) - 0.005, `穿出船壳: (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`);
  }
  assert.ok(Math.min(...room.map(v => v.x)) >= COMPUTER.x0 - 1e-6 && Math.max(...room.map(v => v.x)) <= COMPUTER.x1 + 1e-6);
  assert.ok(Math.min(...room.map(v => v.z)) < 0 && Math.max(...room.map(v => v.z)) > 0, '机房应跨越船体中线');
});

test('上层建筑：底面贴合主甲板，船楼主体不越出船宽', () => {
  const tower = points(superstructure());
  const bottom = Math.min(...tower.map(v => v.y));
  assert.ok(Math.abs(bottom - deckAt((SUPER.x0 + SUPER.x1) / 2)) < 1e-6, `底面 ${bottom} 应贴合甲板`);
  for (const v of tower) {
    assert.ok(v.x >= SUPER.x0 - 0.02 && v.x <= SUPER.x1 + 0.02, `船楼越出前后范围 ${v.x.toFixed(3)}`);
    assert.ok(Math.abs(v.z) <= HULL.half + 1e-6, `船楼越出船宽 ${v.z.toFixed(3)}`);
  }
});

test('剖面封口：上沿贴合地表、下沿到展台底；水体封口只在水面以下且避开船壳', () => {
  const cap = section();
  cap.update(0.3);
  for (const v of points(cap.geometry)) {
    assert.ok(Math.abs(v.z - 0.3) < 1e-6);
    assert.ok(Math.abs(v.y - BLOCK.bottom) < 1e-6 || Math.abs(v.y - heightAt(v.x, 0.3)) < 1e-6);
  }
  const water = waterCap();
  for (const z of [0, 0.2, 0.5]) {
    water.update(z);
    for (const v of points(water.geometry)) {
      assert.ok(v.y <= 1e-6, '水体封口不应高出水面');
      assert.ok(v.y >= heightAt(v.x, z) - 1e-6, '水体封口不应低于河床');
      assert.ok(v.y <= hullBottom(v.x, z) + 1e-6, '水体封口不应进入船壳');
    }
  }
});

test('所有部件都在展台范围内', () => {
  for (const v of [...ship(), ...points(canalProps())]) {
    assert.ok(v.x >= BLOCK.xMin - 1e-6 && v.x <= BLOCK.xMax + 1e-6 && Math.abs(v.z) <= BLOCK.zMax + 1e-6,
      `越出展台 (${v.x.toFixed(3)}, ${v.z.toFixed(3)})`);
    assert.ok(v.y >= BLOCK.bottom);
  }
});
