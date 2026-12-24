import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { CURVE, GLASS, SCREEN, SHELL, SOLID, THRUSTER, paint } from '../src/kit.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '四面体舰壳', '四人冬眠舱', '聚变与低光速推进', '曲率引擎', '穿梭机对接口', '监视与全景系统'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 20 && part.note.length > 5, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明外形或布局为推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('部件目录：不把具体尺寸数字当作原著事实', () => {
  for (const part of catalog) {
    assert.ok(!/\d\s*(米|公里|千米|m\b|km\b)/.test(part.detail + part.note), `${part.title} 出现了尺寸数字`);
  }
});

test('往复：拆解、剖切、隔离 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：四片厚壁壳瓣绕各自棱边外翻，复位后旋转归零', () => {
  const probe = createProbe(), petals = probe.parts[0].userData.petals;
  assert.equal(petals.length, 4);
  probe.pose({ spread: 1 });
  for (const { hinge } of petals) assert.ok(Math.abs(2 * Math.acos(hinge.quaternion.w)) > .7, '壳瓣未外翻');
  probe.pose({ spread: 0 });
  for (const { hinge } of petals) assert.ok(Math.abs(hinge.quaternion.x) + Math.abs(hinge.quaternion.y) + Math.abs(hinge.quaternion.z) < 1e-9);
});

test('材质：舰壳、金属、发光、推进、玻璃、曲率与全景显示分通道', () => {
  assert.ok([SHELL, SOLID, THRUSTER, GLASS, CURVE, SCREEN].every(role => Object.values(paint).some(m => Array.isArray(m) && m[5] === role)));
});

test('拆解：部件组位移等于 travel × spread', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    const [x, y, z] = catalog[i].travel;
    assert.ok(part.position.distanceTo(new Vector3(x, y, z)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  probe.pose({ spread: 0.5 });
  assert.ok(Math.abs(probe.parts[1].position.x - catalog[1].travel[0] / 2) < 1e-9);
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
  const found = sweep(probe, new Vector3(0.28, -0.32, -1).normalize(), [-2.4, 2.4, -2, 2]);
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} 无法被拾取`);
});

test('拾取：正对质心的射线未剖切时命中舰壳，剖切 50% 时穿过切口选中内部', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(0.02, 0.08, 4), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  assert.equal(cutFor(0.5), 0);
  const hit = probe.pick(ray);
  assert.notEqual(hit, -1, '剖切后仍应选中剖面后方的结构');
  const behind = ray.intersectObjects(probe.parts.filter(part => part.visible), true).find(h => {
    if (h.object.userData.index === undefined) return false;
    const local = h.object.worldToLocal(h.point.clone());
    return local.z <= 1e-5;
  });
  assert.ok(behind && behind.point.z <= 1e-5, '剖切后的命中应落在剖面之后');
});

test('拾取：剖切后被剖掉的舱壳不拦截，射线落到剖面之后', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3(-0.12, 0.05, 4), new Vector3(0, 0, -1));
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const hit = ray.intersectObjects(probe.parts, true).find(h => {
    if (h.object.userData.index === undefined) return false;
    const local = h.object.worldToLocal(h.point.clone());
    return local.z <= 1e-5;
  });
  assert.ok(hit && hit.point.z <= 1e-5, '剖切后第一个有效命中应在剖面之后');
  assert.ok(probe.pick(ray) >= 0);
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
