import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  antenna, controlRoom, listeningRoom, pedestal, powerYard, summitProps, terrain, treeSpots
} from '../src/components.mjs';
import { BLOCK, CLAY, CLIFF_X, DISH, SITES, onPlatform } from '../src/layout.mjs';

function points(geometry) {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}

test('峰顶展台：地形封闭在展台块内，悬崖一侧为垂直崖壁', () => {
  const ground = points(terrain());
  for (const v of ground) {
    assert.ok(v.x >= BLOCK.xMin - 1e-6 && v.x <= BLOCK.xMax + 1e-6, `x 越界 ${v.x}`);
    assert.ok(v.z >= BLOCK.zMin - 1e-6 && v.z <= BLOCK.zMax + 1e-6, `z 越界 ${v.z}`);
    assert.ok(v.y >= BLOCK.bottom - 1e-6 && v.y <= 1e-6, `y 越界 ${v.y}`);
  }
  const cliff = ground.filter(v => Math.abs(v.x - CLIFF_X) < 1e-6 && Math.abs(v.z) < 0.5);
  assert.ok(cliff.some(v => Math.abs(v.y) < 1e-6) && cliff.some(v => Math.abs(v.y - BLOCK.bottom) < 1e-6),
    '悬崖一侧应从平台顶面直落到展台底面');
});

test('接地线排：最低点低于胶泥层，且贴近 x = 1.5 崖壁', () => {
  const props = points(summitProps());
  const rope = props.filter(v => v.x > CLIFF_X);
  assert.ok(rope.length > 0, '崖壁外侧应有接地线');
  const lowest = Math.min(...rope.map(v => v.y));
  assert.ok(lowest < -CLAY, `接地线最低点 ${lowest.toFixed(3)} 应低于胶泥层 ${-CLAY}`);
  for (const v of rope) assert.ok(v.x - CLIFF_X < 0.03, `接地线离崖壁过远: ${(v.x - CLIFF_X).toFixed(3)}`);
  assert.ok(Math.abs(rope.find(v => v.y === lowest).z - SITES.post.z) < 0.06, '接地线应从铁柱处垂下');
});

test('天线：口径至少是任一建筑最大边长的 4 倍，且整体悬在平台顶面之上', () => {
  const dish = points(antenna());
  let span = 0;
  for (const v of dish) {
    const offset = v.clone().sub(DISH.pivot);
    const radial = offset.addScaledVector(DISH.axis, -offset.dot(DISH.axis)).length();
    span = Math.max(span, radial);
  }
  const diameter = 2 * span;
  const largest = Math.max(...[SITES.control, SITES.listening, SITES.yard].flatMap(s => s.size));
  assert.ok(diameter >= 4 * largest, `口径 ${diameter.toFixed(2)} 不足建筑最大边长 ${largest} 的 4 倍`);
  const lowest = Math.min(...dish.map(v => v.y));
  assert.ok(lowest > 0.2, `天线最低点 ${lowest.toFixed(3)} 应高于平台`);
});

test('回转基座：坐落在平台顶面，并向上托住俯仰轴', () => {
  const base = points(pedestal());
  const bottom = Math.min(...base.map(v => v.y));
  const top = Math.max(...base.map(v => v.y));
  assert.ok(Math.abs(bottom) < 1e-6, `基座底面 ${bottom} 应贴合平台`);
  assert.ok(top >= DISH.pivot.y, '基座应到达俯仰轴高度');
  for (const v of base) assert.ok(onPlatform(v.x, v.z), '基座超出平台');
});

for (const [name, build, site] of [['发射主控室', controlRoom, SITES.control], ['监听部', listeningRoom, SITES.listening]]) {
  test(`${name}：底面贴合平台、跨越 z = 0，室内设备都在墙内，屋顶可独立掀开`, () => {
    const { body, roof } = build();
    const [w, h, d] = site.size;
    const inside = points(body);
    assert.ok(Math.abs(Math.min(...inside.map(v => v.y))) < 1e-6, '建筑底面应贴合 y = 0');
    assert.ok(Math.max(...inside.map(v => v.y)) <= h + 1e-6, '墙体与设备不应高出屋檐');
    for (const v of inside) {
      assert.ok(Math.abs(v.x - site.x) <= w / 2 + 0.01 && Math.abs(v.z - site.z) <= d / 2 + 0.01,
        `${name} 顶点越出墙体: (${v.x.toFixed(3)}, ${v.z.toFixed(3)})`);
    }
    assert.ok(Math.min(...inside.map(v => v.z)) < 0 && Math.max(...inside.map(v => v.z)) > 0, '建筑应跨越 z = 0');
    const top = points(roof);
    assert.ok(Math.min(...top.map(v => v.y)) >= h - 1e-6, '屋顶应整体位于墙顶之上');
  });
}

test('建筑尺寸：主控室是峰顶最大的建筑', () => {
  const volume = s => s.size[0] * s.size[1] * s.size[2];
  assert.ok(volume(SITES.control) > volume(SITES.listening));
});

test('平台布局：所有建筑与设备都落在平台平坦区内，只有上山高压线伸出平台', () => {
  const inside = (x, z, r = 0) => onPlatform(x - r, z - r) && onPlatform(x + r, z + r);
  const { pedestal: base, helipad, control, listening, yard, pylon, wall, post } = SITES;
  assert.ok(inside(base.x, base.z, base.radius), '回转基座');
  assert.ok(inside(helipad.x, helipad.z, helipad.radius), '直升机坪');
  for (const [name, s] of [['主控室', control], ['监听部', listening], ['电容站', yard]]) {
    assert.ok(inside(s.x, s.z, Math.max(s.size[0], s.size[2]) / 2), name);
  }
  assert.ok(inside(pylon.x, pylon.z, 0.05), '高压铁塔');
  assert.ok(onPlatform(wall.xMin, wall.z) && onPlatform(wall.xMax, wall.z), '前沿围墙');
  assert.ok(onPlatform(post.x, post.z), '接地铁柱');

  for (const v of points(powerYard())) {
    const outgoing = v.z < SITES.pylon.z && Math.abs(v.x - pylon.x) < 0.12;
    assert.ok(onPlatform(v.x, v.z) || outgoing, `电容站顶点越出平台: (${v.x.toFixed(3)}, ${v.z.toFixed(3)})`);
  }
});

test('碰撞：天线与基座不穿入两座建筑与电容站', () => {
  const boxes = [
    ['发射主控室', [...points(controlRoom().body), ...points(controlRoom().roof)]],
    ['监听部', [...points(listeningRoom().body), ...points(listeningRoom().roof)]],
    ['电容站', points(powerYard()).filter(v => v.z > SITES.pylon.z + 0.06)]
  ].map(([name, vs]) => ({
    name,
    min: new Vector3(Math.min(...vs.map(v => v.x)), Math.min(...vs.map(v => v.y)), Math.min(...vs.map(v => v.z))),
    max: new Vector3(Math.max(...vs.map(v => v.x)), Math.max(...vs.map(v => v.y)), Math.max(...vs.map(v => v.z)))
  }));
  for (const [part, vs] of [['天线', points(antenna())], ['回转基座', points(pedestal())]]) {
    for (const v of vs) {
      for (const { name, min, max } of boxes) {
        const hit = v.x > min.x && v.x < max.x && v.y > min.y && v.y < max.y && v.z > min.z && v.z < max.z;
        assert.ok(!hit, `${part} 穿入${name}: (${v.x.toFixed(3)}, ${v.y.toFixed(3)}, ${v.z.toFixed(3)})`);
      }
    }
  }
});

test('林海：树木只长在平台以外的坡面上', () => {
  const trees = treeSpots();
  assert.ok(trees.length >= 60, `树木数量过少: ${trees.length}`);
  for (const t of trees) {
    assert.ok(!onPlatform(t.x, t.z), `树木落在平台上: (${t.x.toFixed(2)}, ${t.z.toFixed(2)})`);
    assert.ok(t.y < -0.09);
  }
});
