import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { bridge, drive, habitat, hull, hullHalf, nozzles, seaTank, weapons } from '../src/components.mjs';
import { DRIVE, HULL, TANK, hullRadius } from '../src/layout.mjs';

function points(geometry) {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}
const radial = v => Math.hypot(v.y, v.z);

test('主舰体：修长纺锤形，最大半径在中段，舰艏收尖，长径比 ≥ 4', () => {
  const length = HULL.bow - HULL.stern;
  let best = -Infinity, at = 0;
  for (let k = 0; k <= 400; k++) {
    const x = HULL.stern + length * k / 400;
    if (hullRadius(x) > best) { best = hullRadius(x); at = x; }
  }
  const u = (at - HULL.stern) / length;
  assert.ok(u > 0.25 && u < 0.75, `最大半径位置 ${u.toFixed(2)} 不在中段`);
  assert.ok(Math.abs(best - HULL.radius) < 1e-3);
  assert.ok(hullRadius(HULL.bow) < 1e-6, '舰艏应收尖');
  assert.ok(hullRadius(HULL.bow - 0.1) < best * 0.3, '舰艏前 0.1 单位应明显收窄');
  assert.ok(hullRadius(HULL.stern) < best * 0.7, '舰尾应收窄以接推进段');
  assert.ok(length / (2 * best) >= 4, `长径比 ${(length / 2 / best).toFixed(2)} 不足 4`);
});

test('主舰体：外壳贴合轮廓函数，横截面为圆形（不是箭形或楔形）', () => {
  const shell = points(hull()).filter(v => v.x > HULL.stern + 0.05 && v.x < HULL.bow - 0.05);
  assert.ok(shell.length > 500);
  for (let x = HULL.stern + 0.2; x < HULL.bow - 0.2; x += 0.3) {
    const slice = shell.filter(v => Math.abs(v.x - x) < 0.04);
    const height = Math.max(...slice.map(v => v.y)) - Math.min(...slice.map(v => v.y));
    const width = Math.max(...slice.map(v => v.z)) - Math.min(...slice.map(v => v.z));
    assert.ok(height / width > 0.9 && height / width < 1.1, `x=${x.toFixed(2)} 截面高宽比 ${(height / width).toFixed(2)}`);
  }
  for (const v of shell) {
    assert.ok(radial(v) <= hullRadius(v.x) + 0.045, `外壳附件离壳过远 x=${v.x.toFixed(2)} r=${radial(v).toFixed(3)}`);
  }
  const xs = shell.map(v => v.x);
  const all = points(hull());
  assert.ok(Math.max(...all.map(v => v.x)) <= HULL.mast + 1e-6 && Math.max(...all.map(v => v.x)) > HULL.bow);
  assert.ok(Math.min(...xs) < HULL.stern + 0.1);
});

test('主舰体：上下半壳均为高细分解析曲面，并带连续解析法线', () => {
  for (const upper of [true, false]) {
    const shell = hullHalf(upper), p = shell.getAttribute('position'), n = shell.getAttribute('normal');
    assert.ok(p.count > 12000 && n.count === p.count);
    for (let i = 0; i < p.count; i++) {
      const v = new Vector3().fromBufferAttribute(p, i);
      if (v.x < HULL.stern || v.x > HULL.bow || Math.hypot(v.y, v.z) < .02) continue;
      assert.ok(Math.abs(Math.hypot(v.y, v.z) - hullRadius(v.x)) < .045);
      assert.ok(Math.abs(n.getX(i) ** 2 + n.getY(i) ** 2 + n.getZ(i) ** 2 - 1) < 1e-5);
    }
  }
});

test('生态环：几何包含透光穹顶、分层农田与独立发光窗点材质通道', () => {
  const finish = habitat().getAttribute('finish');
  const channels = new Set(Array.from({ length: finish.count }, (_, i) => finish.getZ(i)));
  assert.ok(channels.has(6) && channels.has(7) && channels.has(0));
  assert.ok(!channels.has(5), '不再使用整块像素绿鼓面');
});

const inboard = [['舰桥与作战指挥舱', bridge], ['深海加速液舱', () => seaTank().body], ['生态与居住环', habitat]];

test('舱内舱段：舰桥、加速液舱、生态环完全位于外壳之内', () => {
  for (const [name, build] of inboard) {
    for (const v of points(build())) {
      const limit = hullRadius(v.x) - 0.012;
      assert.ok(radial(v) < limit, `${name} 穿出外壳 x=${v.x.toFixed(3)} r=${radial(v).toFixed(3)} 限 ${limit.toFixed(3)}`);
    }
  }
});

test('舱内舱段：沿纵轴依次为生态环、加速液舱、舰桥，互不重叠', () => {
  const spans = inboard.map(([name, build]) => {
    const xs = points(build()).map(v => v.x);
    return { name, min: Math.min(...xs), max: Math.max(...xs) };
  });
  const [bridgeSpan, tankSpan, habSpan] = spans;
  assert.ok(habSpan.max < tankSpan.min, '生态环应在加速液舱之后');
  assert.ok(tankSpan.max < bridgeSpan.min, '加速液舱应在舰桥之后');
});

test('深海加速液舱：18 个浸没舱都浸在液舱内，液体体积覆盖液舱', () => {
  const { pods, liquid } = seaTank();
  assert.equal(pods.length, TANK.rows.length * TANK.around);
  assert.equal(pods.length, 18);
  for (const c of pods) {
    assert.ok(c.x > TANK.x0 && c.x < TANK.x1 && Math.hypot(c.y, c.z) < TANK.radius - 0.03, '浸没舱应在液舱内');
  }
  assert.ok(liquid.radius < TANK.radius && liquid.x0 >= TANK.x0 && liquid.x1 <= TANK.x1);
});

test('武器系统：全部位于舰体外表面或外侧，集中在腹部与两舷下方', () => {
  const arms = points(weapons());
  assert.ok(arms.length > 200);
  for (const v of arms) {
    if (v.x < HULL.stern || v.x > HULL.bow) continue;
    assert.ok(radial(v) >= hullRadius(v.x) - 0.02, `武器深入外壳 x=${v.x.toFixed(3)} r=${radial(v).toFixed(3)}`);
  }
  assert.ok(Math.max(...arms.map(v => v.y)) < 0, '武器应位于舰体中线以下，拆解时向下脱离');
});

test('聚变推进段：位于舰尾之后，环形结构外半径 ≥ 1.6 × 舰体最大半径', () => {
  const engine = points(drive());
  for (const v of engine) assert.ok(v.x <= HULL.stern + 1e-6, `推进段顶点越过舰尾 x=${v.x.toFixed(3)}`);
  const outer = Math.max(...engine.map(radial));
  assert.ok(outer >= 1.6 * HULL.radius, `推进环外半径 ${outer.toFixed(3)} 不足 ${(1.6 * HULL.radius).toFixed(3)}`);
  const ring = engine.filter(v => radial(v) > 1.5 * HULL.radius);
  const ys = ring.map(v => v.y), zs = ring.map(v => v.z);
  assert.ok(Math.min(...ys) < -0.6 && Math.max(...ys) > 0.6 && Math.min(...zs) < -0.6 && Math.max(...zs) > 0.6, '大半径结构应绕纵轴成环');
});

test('喷口：12 个环形喷口加 1 个中央主喷口，全部朝向舰尾', () => {
  const list = nozzles();
  assert.equal(list.length, DRIVE.nozzles + 1);
  for (const n of list) assert.ok(n.x < DRIVE.ring.x0 + 0.1 && n.r > 0.03);
  assert.ok(list.filter(n => Math.hypot(n.y, n.z) > 0.5).length === DRIVE.nozzles);
});
