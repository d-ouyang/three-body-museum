import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor, routeX } from '../src/model.mjs';
import { frame } from '../src/framing.mjs';
import { lugPoint, rimPoint } from '../src/components.mjs';
import { CABLE_ANGLES, CAPSULE, FISSION, MONITORS, ROUTE, SAIL, sailX } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), ['辐射帆', '帆索', '球形太空舱', '冷冻大脑容器', '航线核弹', '航线监测器']);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 40 && part.note.length > 10, `${part.title} 档案文字缺失`);
    assert.ok(part.note.includes('推演'), `${part.title} 注记应说明哪些是推演`);
    assert.ok(Array.isArray(part.travel) && part.travel.length === 3, `${part.title} 缺少拆解位移`);
  }
});

test('原著数据：帆、索、舱、核弹的关键数字与原著一致', () => {
  const all = catalog.map(p => p.detail).join('');
  for (const fact of ['二十五平方千米', '九点三公斤', '五百千米', '四十五厘米', '八百五十克', '五百一十克', '一千零四枚', '三分之二']) {
    assert.ok(all.includes(fact), `缺少原著数据：${fact}`);
  }
  assert.equal(CABLE_ANGLES.length, 4, '原著为四根帆索');
  assert.equal(FISSION.filter(Boolean).length, 4, '六枚中四枚裂变弹，保持原著约三分之二的比例');
});

test('布局：帆在前、舱在后，四根帆索从帆缘连到舱体吊耳，核弹航线位于帆缘之外', () => {
  for (const a of CABLE_ANGLES) {
    const rim = rimPoint(a), lug = lugPoint(a);
    assert.ok(Math.abs(Math.hypot(rim.y, rim.z) - SAIL.radius) < 1e-9);
    assert.ok(lug.x < rim.x - 2, '舱体应远远拖在帆后');
    assert.ok(Math.abs(lug.distanceTo(new Vector3(CAPSULE.x, 0, 0)) - CAPSULE.r - 0.012) < 1e-9);
  }
  assert.ok(sailX(0) > sailX(SAIL.radius), '帆面应向航向（+x）凸出');
  assert.ok(Math.hypot(ROUTE.y, ROUTE.z) > SAIL.radius + 0.1, '核弹应在帆缘之外与帆交错');
  assert.ok(ROUTE.blast < SAIL.rim, '起爆点应在帆缘平面之后');
});

test('往复：拆解、剖切、隔离、推进 4 次后无漂移（共享 assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件组位移等于 travel × spread', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(new Vector3(...catalog[i].travel)) < 1e-9, `${catalog[i].digit} 拆解位移错误`);
  });
  assert.equal(probe.parts[1].position.length(), 0, '帆索保持不动');
});

// Rays come from the camera direction the shell would use for that view.
function viewRay(probe, mode, target) {
  const { q } = frame({ left: 0, right: 1100, top: 0, bottom: 800 }, mode, false);
  const direction = new Vector3(0, 0, -1).applyQuaternion(q.clone().invert());
  probe.root.updateMatrixWorld(true);
  return new Raycaster(target.clone().addScaledVector(direction, -8), direction);
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中（含细细的帆索）', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  const travel = i => new Vector3(...catalog[i].travel);
  const a = CABLE_ANGLES[1];
  const targets = [
    new Vector3(sailX(0.5), 0.5 * Math.cos(2.1), 0.5 * Math.sin(2.1)).add(travel(0)),
    rimPoint(a).lerp(lugPoint(a), 0.5).add(travel(1)),
    new Vector3(CAPSULE.x, 0, 0).add(travel(2)),
    new Vector3(CAPSULE.x, 0, 0).add(travel(3)),
    probe.parts[4].userData.meshes[2].position.clone().add(travel(4)),
    new Vector3(...MONITORS[0].at).add(travel(5))
  ];
  targets.forEach((point, i) => assert.equal(probe.pick(viewRay(probe, 'apart', point)), i, `${catalog[i].digit} 无法被拾取`));
});

test('拾取：未剖切时射线命中太空舱外壳，剖切 50% 时穿过切口选中舱内的冷冻大脑容器', () => {
  const probe = createProbe();
  const ray = () => {
    probe.root.updateMatrixWorld(true);
    return new Raycaster(new Vector3(CAPSULE.x, 0.01, 4), new Vector3(0, 0, -1));
  };
  probe.pose();
  assert.equal(probe.pick(ray()), 2);
  probe.pose({ slice: 0.5 });
  assert.equal(cutFor(0.5), 0);
  assert.equal(probe.pick(ray()), 3);
});

test('拾取：剖切后被剖掉的前半张帆不拦截，命中点落在剖面之后的后半张帆', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(sailX(0.6), 0.3, 4), new Vector3(0, 0, -1));
  const hits = ray.intersectObjects(probe.parts, true).filter(h => h.object.userData.index === 0);
  assert.ok(hits.some(h => h.point.z > 0.1), '射线应先穿过前半张帆的位置');
  const valid = hits.find(h => h.object.worldToLocal(h.point.clone()).z <= 1e-5);
  assert.ok(valid && valid.point.z < 0, '剖切后有效命中应在剖面之后');
  assert.equal(probe.pick(ray), 0);
});

test('拾取：剖切 100% 时整件模型都不可拾取', () => {
  const probe = createProbe();
  probe.pose({ slice: 1 });
  probe.root.updateMatrixWorld(true);
  for (const p of [new Vector3(CAPSULE.x, 0, 4), new Vector3(sailX(0.3), 0, 4), new Vector3(routeX(2.5), ROUTE.y, 4)]) {
    assert.equal(probe.pick(new Raycaster(p, new Vector3(0, 0, -1))), -1);
  }
});

test('核弹推进：核弹沿航线向帆后滑行，抵达起爆点前缩小隐藏，被隐藏的核弹不可拾取', () => {
  const probe = createProbe();
  const bombs = probe.parts[4].userData.meshes;
  probe.pose({});
  const rest = bombs.map(m => m.position.x);
  probe.pose({ effect: 1, time: 0.4 });
  const later = bombs.map(m => m.position.x);
  probe.pose({ effect: 1, time: 0.7 });
  const moved = bombs.map(m => m.position.x);
  assert.notDeepEqual(later, rest);
  assert.ok(moved.filter((x, k) => x < later[k]).length >= 5, '核弹应向 -x（帆后）移动');
  for (const m of bombs) assert.ok(m.position.x >= routeX(0) - 1e-9 && m.position.x <= routeX(ROUTE.count) + 1e-9);

  probe.pose({ effect: 1, time: 0.01 });
  const hidden = bombs.find(m => !m.visible);
  assert.ok(hidden, '刚起爆的核弹应被隐藏');
  probe.root.updateMatrixWorld(true);
  const point = hidden.getWorldPosition(new Vector3());
  assert.notEqual(probe.pick(new Raycaster(point.clone().setZ(4), new Vector3(0, 0, -1))), 4);
});

test('核弹推进：减少动态效果时姿态不随时间变化', () => {
  const probe = createProbe();
  const snap = () => {
    probe.root.updateMatrixWorld(true);
    const values = [];
    probe.root.traverse(node => values.push(...node.matrixWorld.elements, node.visible ? 1 : 0));
    return values;
  };
  probe.pose({ effect: 1, time: 1, steady: true });
  const a = snap();
  probe.pose({ effect: 1, time: 5.7, steady: true });
  assert.deepEqual(snap(), a);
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
