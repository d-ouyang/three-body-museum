import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { SPLIT, TRAVEL } from '../src/layout.mjs';
import { bow, comm, engine, hull, plaza, pod } from '../src/components.mjs';

test('往复：拆解、剖切、隔离 4 次后无漂移，可见性复原（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 TRAVEL × spread，两条侧舷舱段沿 z 向两侧展开', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...TRAVEL[i])) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  const sides = probe.parts[2].children.map(child => [child.userData.side, child.position.z]);
  assert.deepEqual(sides.sort((a, b) => a[0] - b[0]), [[-1, -SPLIT], [1, SPLIT]]);
  probe.pose({});
  for (const child of probe.parts[2].children) assert.ok(Math.abs(child.position.z) < 1e-12);
});

function sweep(probe, direction, [x0, x1, y0, y1], step = 0.025) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  for (let x = x0; x <= x1; x += step) {
    for (let y = y0; y <= y1; y += step) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组舱段都能被射线选中（含两侧舱段）', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  for (const direction of [new Vector3(-0.3, -0.4, 1), new Vector3(0.2, -0.5, -1)]) {
    const found = sweep(probe, direction.normalize(), [-3.4, 2.8, -1.4, 1.9]);
    for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
  }
});

test('拾取：剖切 50% 时被剖掉的舰壳不拦截，射线穿过切口选中舱内的聚变环', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-1.12, 0.24, -6), new Vector3(0, 0, 1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0, '未剖切时先命中主舰体外壳');
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray), 4, '剖切后应命中聚变引擎');
});

test('拾取：剖切后返回的命中点都在剖面保留一侧，与着色器丢弃规则一致', () => {
  const probe = createProbe();
  for (const slice of [0.3, 0.5, 0.7]) {
    probe.pose({ slice });
    probe.root.updateMatrixWorld(true);
    const cut = cutFor(slice);
    const ray = new Raycaster();
    for (let x = -2.1; x <= 1.9; x += 0.1) {
      for (let y = -0.4; y <= 0.9; y += 0.1) {
        ray.set(new Vector3(x, y, -6), new Vector3(0, 0, 1));
        const index = probe.pick(ray);
        if (index < 0) continue;
        const hit = ray.intersectObjects(probe.parts, true).find(h => {
          const local = h.object.worldToLocal(h.point.clone());
          return h.object.userData.index !== undefined && local.z >= cut - 1e-5;
        });
        assert.ok(hit, `剖切 ${slice} 时 (${x.toFixed(1)}, ${y.toFixed(1)}) 拾取到被剖掉的部分`);
        assert.equal(hit.object.userData.index, index);
      }
    }
  }
});

test('拾取：剖切 50% 时侧舷舱段只剩右舷一条，左舷一侧射线落空或落在舰体上', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(0, -0.02, -6), new Vector3(0, 0, 1));
  assert.equal(probe.pick(ray), 0);
  ray.set(new Vector3(0, 0.02, 6), new Vector3(0, 0, -1));
  assert.equal(probe.pick(ray), 2, '从右舷射来先命中保留下来的右舷舱段');
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 4, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 4));
  assert.equal(probe.parts[4].scale.x, 1);
  assert.equal(probe.parts[4].position.length(), 0);
  probe.pose({ isolated: 4, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});

test('几何：实心体三角形绕序与法线一致（剖面背面才能正确显示为斜线截面）', () => {
  const geometries = { hull: hull(), bow: bow(), port: pod(-1), starboard: pod(1), plaza: plaza(), engine: engine(), comm: comm() };
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), face = new Vector3(), normal = new Vector3(), m = new Vector3();
  for (const [name, geometry] of Object.entries(geometries)) {
    const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal');
    const kind = geometry.getAttribute('finish'), index = geometry.index.array;
    let bad = 0, checked = 0;
    for (let t = 0; t < index.length; t += 3) {
      const [i, j, k] = [index[t], index[t + 1], index[t + 2]];
      if (kind.getZ(i) < 0.5) continue;
      a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, j); c.fromBufferAttribute(p, k);
      face.subVectors(b, a).cross(m.subVectors(c, a));
      if (face.lengthSq() < 1e-16) continue;
      normal.fromBufferAttribute(n, i).add(m.fromBufferAttribute(n, j)).add(m.fromBufferAttribute(n, k));
      checked++;
      if (face.dot(normal) <= 0) bad++;
    }
    assert.ok(checked > 50 && bad <= checked * 0.002, `${name}: ${bad}/${checked} 个实心三角形绕序与法线相反`);
  }
});

test('几何：舰体为粗壮的六棱柱，侧舷舱段在舰体两侧、舷窗面向外侧', () => {
  const span = geometry => { geometry.computeBoundingBox(); return geometry.boundingBox; };
  const body = span(hull({ interior: false }));
  const length = body.max.x - body.min.x, beam = body.max.z - body.min.z;
  assert.ok(length / beam < 3, '舰体应粗壮，长宽比小于 3');
  assert.ok(Math.abs(body.max.y - 0.433) < 0.03, '六棱柱平顶');
  const port = span(pod(-1)), starboard = span(pod(1));
  assert.ok(port.max.z < -0.45 && starboard.min.z > 0.45, '两条舱段位于舰体两侧');
});
