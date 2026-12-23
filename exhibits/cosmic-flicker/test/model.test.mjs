import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { GLASSES, STAGE } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '3K 眼镜', '镜片与波长转换模块', '九米天线阵列', '五十米射电望远镜', '卫星数据实验室', '天文馆展台与眼镜箱'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，展台不动，实验室屋顶掀开', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[5].position.length(), 0);
  const roof = probe.parts[4].children.find(child => child.userData.roof);
  assert.ok(roof.position.y > 0.2);
  probe.pose({});
  assert.equal(roof.position.y, 0);
});

test('剖切：滑块 50% 时剖面恰好落在 3K 眼镜中心', () => {
  assert.equal(cutFor(0), 9);
  assert.ok(Math.abs(cutFor(0.5) - GLASSES.center.z) < 1e-9);
  assert.ok(cutFor(0.01) > STAGE.radius, '刚开始剖切时剖面在展台前方');
  assert.ok(cutFor(1) < -STAGE.radius, '剖到底时剖面在展台后方');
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

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.25, -0.4, -1).normalize(), [-2.4, 2.4, -1.2, 2.2]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正对眼镜鼻梁的射线未剖切时命中外壳，剖切 50% 时穿过切口选中转换模块', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0, GLASSES.center.y + 0.03, 6), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 1);
});

test('拾取：剖切掉的展台前缘不再拦截射线，与画面一致', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-0.6, 3, 1.5), new Vector3(0, -1, 0));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 5);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), -1);
});

test('拾取：任何剖切深度下，命中点都不在剖面前方', () => {
  const probe = createProbe();
  const direction = new Vector3(0.1, -0.35, -1).normalize();
  for (const slice of [0.25, 0.5, 0.7, 0.85]) {
    probe.pose({ slice });
    probe.root.updateMatrixWorld(true);
    const cut = cutFor(slice);
    const ray = new Raycaster();
    for (let x = -1.8; x <= 1.8; x += 0.1) {
      for (let y = -0.4; y <= 1; y += 0.1) {
        ray.set(new Vector3(x, y, 0).addScaledVector(direction, -8), direction);
        const id = probe.pick(ray);
        if (id < 0) continue;
        const hit = ray.intersectObjects(probe.parts, true)
          .find(h => h.object.userData.index !== undefined && h.point.z <= cut + 1e-5);
        assert.ok(hit, `${slice} 剖切时拾取到了不可见的部分`);
        assert.equal(hit.object.userData.index, id);
      }
    }
  }
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.equal(probe.parts[2].position.length(), 0);
  probe.pose({ isolated: 2, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
