import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Scene, Vector3 } from 'three';
import { createProbe } from '../src/model.mjs';
import { forwardFour } from '../src/effects.mjs';
import { DRIVE } from '../src/layout.mjs';

function setup() {
  const probe = createProbe();
  const scene = new Scene();
  scene.add(probe.root);
  const update = forwardFour(probe, scene);
  const fx = [];
  probe.root.traverse(node => { if (node.userData.effect) fx.push(node); });
  return { probe, update, fx };
}

test('前进四：开启后尾焰与发光液体出现，关闭后消失', () => {
  const { probe, update, fx } = setup();
  const plumes = fx.filter(m => m.userData.effect === 'plume');
  const liquid = fx.filter(m => m.userData.effect === 'liquid');
  assert.equal(plumes.length, DRIVE.nozzles + 2);
  assert.equal(liquid.length, 1);
  probe.pose({ effect: 1 });
  update({ effect: 1 }, { solo: -1, time: 1, steady: true });
  assert.ok(fx.every(m => m.visible));
  update({ effect: 0 }, { solo: -1, time: 1, steady: true });
  assert.ok(fx.every(m => !m.visible));
});

test('前进四：单件查看时只在 03 加速液舱或 06 推进段显示对应特效', () => {
  const { update, fx } = setup();
  const visible = kind => fx.filter(m => m.userData.effect === kind).every(m => m.visible);
  update({ effect: 1 }, { solo: 2, time: 0, steady: true });
  assert.ok(visible('liquid') && !fx.some(m => m.userData.effect === 'plume' && m.visible));
  update({ effect: 1 }, { solo: 5, time: 0, steady: true });
  assert.ok(visible('plume') && !fx.some(m => m.userData.effect === 'liquid' && m.visible));
  update({ effect: 1 }, { solo: 1, time: 0, steady: true });
  assert.ok(fx.every(m => !m.visible));
});

test('前进四：尾焰不拦截拾取，穿过尾焰的射线未命中部件时返回 -1', () => {
  const { probe, update, fx } = setup();
  probe.pose({ effect: 1 });
  update({ effect: 1 }, { solo: -1, time: 0, steady: true });
  probe.root.updateMatrixWorld(true);
  const ray = new Raycaster(new Vector3(DRIVE.main.x1 - 0.5, 0, 3), new Vector3(0, 0, -1));
  const plume = fx.find(m => m.userData.effect === 'plume');
  plume.geometry.computeBoundingBox();
  assert.ok(plume.geometry.boundingBox.min.x < DRIVE.main.x1 - 0.5, '尾焰应延伸到测试射线处');
  assert.equal(probe.pick(ray), -1);
});

test('前进四：特效材质与部件共用同一个剖切 uniform', () => {
  const { probe, fx } = setup();
  for (const m of fx) assert.equal(m.material.uniforms.cutZ, probe.uniforms.cutZ);
  assert.equal(fx.find(m => m.userData.effect === 'liquid').material.uniforms.level, probe.uniforms.level);
});
