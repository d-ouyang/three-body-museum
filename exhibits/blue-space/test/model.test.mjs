import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Vector3 } from 'three';
import { assertRoundTrip } from '@three-body/shell/testing.mjs';
import { catalog, createProbe } from '../src/model.mjs';
import { TRAVEL, WING } from '../src/layout.mjs';

const settle = (probe, state) => {
  probe.pose(state);
  probe.root.updateMatrixWorld(true);
};

test('往复：拆解、剖切、四维、单件隔离反复 4 次后所有节点无漂移', () => {
  assertRoundTrip(createProbe);
});

test('拆解：部件按 travel × spread 位移，两翼散热板分别向两侧外移', () => {
  const probe = createProbe();
  settle(probe, { spread: 1 });
  probe.parts.forEach((part, i) => {
    const [x, y, z] = TRAVEL[i];
    assert.ok(part.position.distanceTo(new Vector3(x, y, z)) < 1e-9, `${catalog[i].digit} 位移错误`);
  });
  const wings = probe.parts[3].children.filter(child => child.userData.side);
  assert.equal(wings.length, 2, '散热板应由左右两个子网格组成');
  for (const wing of wings) assert.ok(Math.abs(wing.position.z - wing.userData.side * WING.split) < 1e-9);
  settle(probe, { spread: 0.5 });
  for (const wing of wings) assert.ok(Math.abs(wing.position.z - wing.userData.side * WING.split * 0.5) < 1e-9);
});

test('拾取：拆解 100% 时用俯视与斜视射线网格扫描，6 组部件都能被选中', () => {
  const probe = createProbe();
  settle(probe, { spread: 1 });
  const ray = new Raycaster();
  const found = new Set();
  for (const direction of [new Vector3(0, -1, 0), new Vector3(-0.3, -0.6, -0.75).normalize()]) {
    for (let x = -3.4; x <= 2.6; x += 0.06) {
      for (let z = -2.6; z <= 2.6; z += 0.06) {
        ray.set(new Vector3(x, 0.4, z).addScaledVector(direction, -4), direction);
        found.add(probe.pick(ray));
      }
    }
  }
  for (let i = 0; i < 6; i++) assert.ok(found.has(i), `${catalog[i].digit} ${catalog[i].title} 无法被拾取`);
});

// Horizontal ray from starboard through the ecology module's planting tiers.
const ecoRay = () => new Raycaster(new Vector3(0.74, 0.02, 3), new Vector3(0, 0, -1));

test('剖视拾取：同一条右舷射线未剖切时命中舰体外壳，剖切 50% 时穿过外壳选中生态循环舱', () => {
  const probe = createProbe();
  settle(probe, {});
  assert.equal(probe.pick(ecoRay()), 0);
  settle(probe, { slice: 0.5 });
  assert.equal(probe.pick(ecoRay()), 2);
});

test('生态舱开口：舰背蒙皮在穹顶下方镂空，剖切后从开口位置射入的射线不会被舰体蒙皮拦截', () => {
  const probe = createProbe();
  const skin = probe.parts[0].children.find(child => child.userData.shell);
  assert.ok(skin.userData.hollow, '舰体蒙皮应声明生态舱开口');
  // At ridge height the ray crosses the port dorsal skin at z ≈ -0.024, inside
  // the dome: the opening lets it through to the dome wall behind.
  settle(probe, { slice: 0.5 });
  const ray = new Raycaster(new Vector3(0.8, 0.15, 3), new Vector3(0, 0, -1));
  assert.equal(probe.pick(ray), 2);
  const aft = new Raycaster(new Vector3(0.3, 0.15, 3), new Vector3(0, 0, -1));
  assert.equal(probe.pick(aft), 0, '穹顶以外的舰背蒙皮仍应拦截');
});

test('剖视拾取：剖切 50% 时右舷散热板整体被剖掉，不能被拾取', () => {
  const probe = createProbe();
  const down = new Raycaster(new Vector3(-1.4, 1, 1.2), new Vector3(0, -1, 0));
  settle(probe, {});
  assert.equal(probe.pick(down), 3);
  settle(probe, { slice: 0.5 });
  assert.equal(probe.pick(down), -1);
});

test('四维拾取：开启四维空间后外壳不再拦截，同一条射线选中生态循环舱；关闭后恢复', () => {
  const probe = createProbe();
  settle(probe, { effect: 1 });
  assert.equal(probe.pick(ecoRay()), 2);
  const bridgeRay = new Raycaster(new Vector3(-0.27, 0.05, 3), new Vector3(0, 0, -1));
  assert.equal(probe.pick(bridgeRay), 1, '四维时应能直接点中舰体内的深海加速舱');
  settle(probe, {});
  assert.equal(probe.pick(ecoRay()), 0);
  assert.equal(probe.pick(bridgeRay), 0);
});

test('四维附件：线框与半透明薄层只在四维时显示，且不参与射线拾取', () => {
  const probe = createProbe();
  const overlays = [];
  probe.root.traverse(node => { if (node.userData.overlay) overlays.push(node); });
  assert.ok(overlays.length >= 6, '外壳应带有线框与薄层附件');
  settle(probe, {});
  assert.ok(overlays.every(node => !node.visible));
  settle(probe, { effect: 1 });
  assert.ok(overlays.every(node => node.visible));
  const ray = ecoRay();
  for (const node of overlays) assert.equal(ray.intersectObject(node).length, 0);
});

test('单件隔离：其余部件缩小并最终隐藏，被选部件保持原位', () => {
  const probe = createProbe();
  settle(probe, { isolated: 2, isolation: 1 });
  probe.parts.forEach((part, i) => assert.equal(part.visible, i === 2));
  assert.equal(probe.parts[2].scale.x, 1);
  assert.ok(probe.parts[2].position.length() < 1e-12);
});
