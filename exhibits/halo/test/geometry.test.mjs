import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {
  band, cabin, ecology, lander, radiators, reactor, ring
} from '../src/components.mjs';
import { CABIN, ECO, HUB, LANDER, REACTOR, RING, VANES } from '../src/layout.mjs';

function points(geometry) {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}
const radial = v => Math.hypot(v.y, v.z);
const span = (vs, key) => [Math.min(...vs.map(v => v[key])), Math.max(...vs.map(v => v[key]))];

const parts = { ring: ring(), cabin: cabin(), ecology: ecology(), reactor: reactor(), radiators: radiators(), lander: lander() };
const spine = [...points(parts.cabin), ...points(parts.ecology), ...points(parts.reactor)];

test('尺度：引擎环直径 ≥ 4 × 中轴最大直径，且 ≥ 0.8 × 中轴总长（含散热翼）', () => {
  const diameter = 2 * Math.max(...points(parts.ring).map(radial));
  const spineDiameter = 2 * Math.max(...spine.map(radial));
  const [x0, x1] = span([...spine, ...points(parts.radiators)], 'x');
  assert.ok(diameter >= 4 * spineDiameter, `环直径 ${diameter.toFixed(2)} 不足中轴直径 ${spineDiameter.toFixed(2)} 的 4 倍`);
  assert.ok(diameter >= 0.8 * (x1 - x0), `环直径 ${diameter.toFixed(2)} 不足中轴总长 ${(x1 - x0).toFixed(2)} 的 80%`);
});

test('环心：乘员舱跨越环平面 x = 0，并以 x 轴为中心', () => {
  const vs = points(parts.cabin).filter(v => radial(v) < CABIN.radius + 1e-6);
  const [x0, x1] = span(vs, 'x');
  assert.ok(x0 < 0 && x1 > 0, '乘员舱应穿过环平面');
  const [y0, y1] = span(vs, 'y'), [z0, z1] = span(vs, 'z');
  assert.ok(Math.abs(y0 + y1) < 0.02 && Math.abs(z0 + z1) < 0.02, '乘员舱舱壳应以 x 轴为中心');
});

test('引擎环：环带位于 x∈[-w/2, w/2] 的扁平环形区域，辐条连到轮毂', () => {
  const vs = points(parts.ring);
  for (const v of vs) {
    assert.ok(Math.abs(v.x) <= RING.width / 2 + 0.03, `环部件沿 x 越界 ${v.x.toFixed(3)}`);
    assert.ok(radial(v) >= HUB.inner - 1e-6, `环部件伸入轮毂内侧 r=${radial(v).toFixed(3)}`);
  }
  const hubPoints = vs.filter(v => radial(v) < HUB.outer + 0.01);
  assert.ok(hubPoints.length > 0, '缺少轮毂套环');
});

test('引擎环：周向至少 128 段，并具备 24 组独立能量节点几何', () => {
  assert.ok(RING.segments >= 128);
  assert.ok(band().getAttribute('position').count >= RING.segments * 80);
  const finish = parts.ring.getAttribute('finish');
  let emitterVertices = 0;
  for (let i = 0; i < finish.count; i++) if (finish.getZ(i) === 2) emitterVertices++;
  assert.equal(emitterVertices, RING.emitters * 24, '每个盒状发光嵌件应有 24 个顶点');
});

test('布局：各部件位于设计范围内', () => {
  const inside = (name, vs, xRange, rMax) => {
    for (const v of vs) {
      assert.ok(v.x >= xRange[0] - 1e-6 && v.x <= xRange[1] + 1e-6, `${name} x 越界 ${v.x.toFixed(3)}`);
      assert.ok(radial(v) <= rMax + 1e-6, `${name} 半径越界 ${radial(v).toFixed(3)}`);
    }
  };
  inside('乘员舱', points(parts.cabin), [CABIN.aft, CABIN.nose], CABIN.reach);
  inside('生态舱', points(parts.ecology), [ECO.aft, ECO.fore], ECO.radius);
  inside('动力舱', points(parts.reactor), [REACTOR.aft, REACTOR.fore], REACTOR.radius);
  inside('散热翼', points(parts.radiators), [VANES.aft, VANES.fore], VANES.outer);
  const boat = points(parts.lander);
  assert.ok(Math.max(...boat.map(v => v.y)) <= -ECO.radius + 0.02, '着陆艇应挂在生态舱腹部下方');
  assert.ok(Math.min(...boat.map(v => v.y)) >= LANDER.y - 0.15);
});

test('互不穿插：中轴舱段不进入轮毂套环与环带，散热翼远离环带', () => {
  for (const v of spine) {
    if (Math.abs(v.x) <= HUB.width / 2 + 0.01) assert.ok(radial(v) < HUB.inner, `中轴舱段穿入轮毂 r=${radial(v).toFixed(3)}`);
    assert.ok(radial(v) < RING.inner - 0.3, '中轴舱段接近环带');
  }
  for (const v of points(parts.radiators)) assert.ok(v.x < -RING.width / 2 - 0.5, '散热翼接近环带');
  for (const v of points(parts.lander)) assert.ok(v.x < -RING.width / 2 - 0.05, '着陆艇接近环带');
});

test('动力舱：燃料罐与聚变环都收在舱壳之内', () => {
  const shell = REACTOR.profile;
  const hullAt = x => {
    for (let k = 0; k < shell.length - 1; k++) {
      const [xa, ra] = shell[k], [xb, rb] = shell[k + 1];
      if ((x - xa) * (x - xb) <= 0) return ra + (rb - ra) * (x - xa) / (xb - xa || 1);
    }
    return 0;
  };
  for (const v of points(reactor({ shell: false }))) {
    if (v.x < REACTOR.nozzle) continue;
    assert.ok(radial(v) < hullAt(v.x) - 0.005, `舱内设备伸出舱壳 x=${v.x.toFixed(3)} r=${radial(v).toFixed(3)}`);
  }
});

// Every solid-marked triangle must wind outward so its back faces only show
// through a section cut, where the shader paints them as section fill.
test('实心体：三角形绕序与顶点法线一致，环带法线朝截面外侧', () => {
  for (const [name, geometry] of Object.entries(parts)) {
    const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
    const kind = geometry.getAttribute('finish'), index = geometry.index.array;
    const a = new Vector3(), b = new Vector3(), c = new Vector3(), face = new Vector3(), normal = new Vector3();
    let bad = 0, checked = 0;
    for (let t = 0; t < index.length; t += 3) {
      const [i, j, k] = [index[t], index[t + 1], index[t + 2]];
      if (kind.getZ(i) < 0.5) continue;
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j); c.fromBufferAttribute(p, k);
      face.subVectors(c, b).cross(a.clone().sub(b));
      if (face.length() < 1e-10) continue;
      normal.fromBufferAttribute(n, i).add(new Vector3().fromBufferAttribute(n, j)).add(new Vector3().fromBufferAttribute(n, k));
      checked++;
      if (face.dot(normal) <= 0) bad++;
    }
    assert.ok(bad <= checked * 0.002, `${name}: ${bad}/${checked} 个实心三角形绕序与法线相反`);
  }
  const shell = band();
  const p = shell.getAttribute('position'), n = shell.getAttribute('normal');
  let outward = 0, total = 0;
  for (let i = 0; i < p.count; i++) {
    const v = new Vector3().fromBufferAttribute(p, i);
    const r = radial(v);
    const centre = new Vector3(0, v.y, v.z).multiplyScalar(RING.mid / r);
    const nv = new Vector3().fromBufferAttribute(n, i);
    total++;
    if (nv.dot(v.clone().sub(centre)) > 0) outward++;
  }
  assert.ok(total > 100 && outward / total > 0.99, `环带法线朝外比例 ${(outward / total).toFixed(3)}`);
});
