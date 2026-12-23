import test from 'node:test';
import assert from 'node:assert/strict';
import { createOrbits, DT, HISTORY } from '../src/orbits.mjs';
import { BALL, BASE, COILS, DECK, FLIGHT, FRAME, REST } from '../src/layout.mjs';

test('积分：固定步长、可复现，倒回时间会从初始构型重新开始', () => {
  const a = createOrbits(), b = createOrbits();
  a.advance(9.3);
  for (let t = 0; t <= 9.3; t += 0.37) b.advance(t);
  b.advance(9.3);
  assert.deepEqual(Array.from(a.positions), Array.from(b.positions));
  a.advance(0);
  assert.equal(a.time, 0);
  assert.deepEqual(Array.from(a.positions), REST.flat());
  a.advance(9.3);
  assert.deepEqual(Array.from(a.positions), Array.from(b.positions));
});

test('积分：轨道混沌而非周期——相隔一段时间的构型互不重复', () => {
  const o = createOrbits();
  const snaps = [];
  for (let t = 5; t <= 60; t += 5) {
    o.advance(t);
    snaps.push(Array.from(o.positions));
  }
  for (let i = 0; i < snaps.length; i++) {
    for (let j = i + 1; j < snaps.length; j++) {
      const d = Math.hypot(...snaps[i].map((v, k) => v - snaps[j][k]));
      assert.ok(d > 0.02, `第 ${i} 与第 ${j} 个采样构型几乎相同`);
    }
  }
});

test('积分：十分钟内三颗球始终留在支架之内、不碰线圈与顶部传感舱、几乎不相互穿插', () => {
  const o = createOrbits();
  const coilTop = DECK.y + DECK.yoke + DECK.coilHeight + 0.012;
  let minGap = Infinity;
  for (let t = 0; t <= 600; t += DT * 6) {
    o.advance(t);
    const p = o.positions;
    for (let i = 0; i < 3; i++) {
      const x = p[i * 3], y = p[i * 3 + 1] + FLIGHT.center[1], z = p[i * 3 + 2];
      assert.ok(Math.hypot(x, z) + BALL.radius < FRAME.radius - FRAME.post, `t=${t.toFixed(2)} 第 ${i} 颗球撞上立柱`);
      assert.ok(y - BALL.radius > coilTop, `t=${t.toFixed(2)} 第 ${i} 颗球落到线圈上`);
      assert.ok(y + BALL.radius < FRAME.top - 0.06, `t=${t.toFixed(2)} 第 ${i} 颗球撞上顶部传感舱`);
      for (let j = i + 1; j < 3; j++) {
        minGap = Math.min(minGap, Math.hypot(x - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], z - p[j * 3 + 2]));
      }
    }
  }
  assert.ok(minGap > 2 * BALL.radius * 0.85, `两球最近距离 ${minGap.toFixed(3)} 过小`);
  assert.ok(BASE.top < coilTop && COILS.length === 7);
});

test('轨迹历史：最新样本等于当前位置，未记录的样本返回 null', () => {
  const o = createOrbits();
  const out = [0, 0, 0];
  assert.equal(o.recorded, 1);
  assert.equal(o.past(1, 0, out), null);
  o.advance(20);
  assert.equal(o.recorded, HISTORY);
  o.past(0, 2, out);
  assert.ok(Math.abs(out[0] - o.positions[6]) < 1e-6 && Math.abs(out[1] - o.positions[7]) < 1e-6);
});
