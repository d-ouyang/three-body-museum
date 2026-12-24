import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe, cutFor } from '../src/model.mjs';
import { TANK } from '../src/layout.mjs';

test('部件目录：6 组部件，编号 01–06 依次排列，档案字段齐全', () => {
  assert.equal(catalog.length, 6);
  assert.deepEqual(catalog.map(p => p.digit), ['01', '02', '03', '04', '05', '06']);
  assert.deepEqual(catalog.map(p => p.title), [
    '主舰体外壳', '舰桥与作战指挥舱', '深海加速液舱', '生态与居住环', '武器系统', '聚变推进段'
  ]);
  for (const part of catalog) {
    assert.ok(['原著设定', '原著 / 推演', '同人推演'].includes(part.tag), `${part.title} 来源标签无效`);
    assert.ok(part.detail.length > 30 && part.note.length > 8, `${part.title} 档案文字缺失`);
    assert.ok(part.travel instanceof Vector3, `${part.title} travel 应为向量`);
  }
  assert.ok(catalog.every(p => /推演/.test(p.tag + p.note)), '每个部件都应注明推演部分');
});

test('拆解：位移 = travel × spread；舱段上抽、武器下落、推进段后退', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  probe.parts.forEach((part, i) => {
    assert.ok(part.position.distanceTo(catalog[i].travel) < 1e-9, `${catalog[i].digit} 位移错误`);
  });
  probe.pose({ spread: 0.4 });
  assert.ok(Math.abs(probe.parts[2].position.y - 0.4 * catalog[2].travel.y) < 1e-9);
  assert.ok(catalog[1].travel.y > 0.6 && catalog[2].travel.y > 0.6 && catalog[3].travel.y > 0.6);
  assert.ok(catalog[4].travel.y < -0.4);
  assert.ok(catalog[5].travel.x < -0.4);
  assert.equal(catalog[0].travel.length(), 0);
});

test('往复：拆解、剖切、隔离往复 4 次后所有节点回到原位（assertRoundTrip）', () => {
  assertRoundTrip(createProbe);
});

test('部件网格：userData.index 与目录序号一致', () => {
  const probe = createProbe();
  probe.parts.forEach((part, i) => {
    const meshes = [];
    part.traverse(node => { if (node.isMesh) meshes.push(node); });
    assert.ok(meshes.length > 0);
    for (const mesh of meshes) assert.equal(mesh.userData.index, i);
  });
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  probe.pose({ isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.equal(probe.parts[2].position.length(), 0);
  probe.pose({ isolated: 2, isolation: 0.5 });
  assert.ok(probe.parts[0].visible && Math.abs(probe.parts[0].scale.x - 0.5) < 1e-9);
});

function scan(probe, direction) {
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster();
  const found = new Map();
  for (let x = -3.2; x <= 3.2; x += 0.045) {
    for (let y = -2; y <= 2.2; y += 0.045) {
      ray.set(new Vector3(x, y, 0).addScaledVector(direction, -4), direction);
      const id = probe.pick(ray);
      found.set(id, (found.get(id) ?? 0) + 1);
    }
  }
  return found;
}

test('拾取：拆解 100% 时 6 组部件都能被射线选中', () => {
  const probe = createProbe();
  probe.pose({ spread: 1 });
  for (const direction of [new Vector3(0.35, -0.4, -1), new Vector3(0, 0, -1), new Vector3(-0.3, -0.5, -1)]) {
    const found = scan(probe, direction.normalize());
    for (let i = 0; i < 6; i++) assert.ok(found.get(i) > 3, `方向 ${direction.toArray().map(v => v.toFixed(2))} 下 ${catalog[i].digit} 无法被拾取`);
  }
});

test('剖视拾取：同一条穿过加速液舱的射线，未剖切命中外壳，剖切 50% 命中加速液舱', () => {
  const probe = createProbe();
  const ray = new Raycaster(new Vector3((TANK.x0 + TANK.x1) / 2, 0, 3), new Vector3(0, 0, -1));
  probe.pose();
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 0);
  probe.pose({ slice: 0.5 });
  assert.ok(Math.abs(cutFor(0.5)) < 1e-12);
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 2);
  probe.pose({ slice: 0.5, effect: 1 });
  probe.root.updateMatrixWorld(true);
  assert.equal(probe.pick(ray), 2, '前进四开启后拾取结果不变');
});

test('拆解：01 两瓣外壳反向抬起并外翻，内部舱壁不随壳瓣移动', () => {
  const probe = createProbe();
  const [top, bottom, spine] = probe.parts[0].children;
  probe.pose({ spread: 1 });
  assert.ok(top.position.y > .6 && bottom.position.y < -.6);
  assert.ok(top.rotation.x < -.4 && bottom.rotation.x > .4);
  assert.equal(spine.position.length(), 0);
  assert.equal(spine.rotation.x, 0);
  probe.pose({ spread: 0 });
  assert.equal(top.position.length(), 0);
  assert.equal(bottom.position.length(), 0);
});

test('剖视拾取：剖切 50% 时舰桥与生态环同样能透过剖开的外壳被选中', () => {
  const probe = createProbe();
  probe.pose({ slice: 0.5 });
  probe.root.updateMatrixWorld(true);
  const pickAt = (x, y) => probe.pick(new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)));
  assert.equal(pickAt(1.3, -0.04), 1);
  assert.equal(pickAt(-0.2, 0.15), 3);
});
