import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '遮光罩', '主镜筒', '组合主镜', '仪器舱', '太阳能帆板', '观测成像屏'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明外形或布局为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread，主镜筒保持不动', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    const [x, y, z] = catalog[i].travel;
    assert.ok(part.position.distanceTo(new Vector3(x, y, z)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0);
});

function sweep(probe, direction, range) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Set();
  const [x0, x1, y0, y1] = range;
  for (let x = x0; x <= x1; x += 0.04) {
    for (let y = y0; y <= y1; y += 0.04) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -6), direction);
      found.add(probe.pick(ray));
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const found = sweep(probe, new Vector3(0.28, -0.32, -1).normalize(), [-1.8, 2.1, -1.3, 1.3]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正对镜筒的射线未剖切时命中筒壁或遮光罩，剖切 50% 时落到后半结构', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0.12, 0.2, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  const whole = probe.pick(ray);
  assert.ok(whole === 0 || whole === 1, `未剖切时应命中遮光罩或主镜筒，得到 ${whole}`);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.ok(Math.abs(cutFor(0.5)) < 1e-9);
  const cut = probe.pick(ray);
  assert.ok(cut >= 0, '剖切 50% 后仍应能选中部件');
  const hit = ray.intersectObjects(probe.parts, true).find(h => {
    if (h.object.userData.index === undefined) return false;
    const local = h.object.worldToLocal(h.point.clone());
    return local.z <= 1e-5;
  });
  assert.ok(hit && hit.object.worldToLocal(hit.point.clone()).z <= 1e-5, '剖切后第一个有效命中应在剖面之后');
});

test('拾取：剖切后被剖掉的前半筒壁不拦截', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-0.7, 0.16, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const id = probe.pick(ray);
  assert.ok(id === 3 || id === 1 || id === 4, `剖开仪器舱附近应落到后半结构，得到 ${id}`);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 3, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 3));
  assert.equal(probe.parts[3].scale.x, 1);
  assert.equal(probe.parts[3].position.length(), 0);
  probe.pose({ isolated: 3, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && probe.parts[0].scale.x < 0.51);
});
