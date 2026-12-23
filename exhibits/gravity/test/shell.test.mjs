import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Group, Vector3 } from 'three';
import { assertFramed, assertRoundTrip } from '@three-body/shell/testing.mjs';
import { renderPage } from '@three-body/shell/page.mjs';
import exhibit from '../src/exhibit.mjs';
import { catalog, createProbe, HULL_RADIUS } from '../src/model.mjs';

test('适配器：拆合、剖切、隔离往复无漂移', () => {
  assertRoundTrip(createProbe);
});

// The hull is a cylinder, so its axis-aligned box overstates the silhouette the
// framing fits. Every visible vertex becomes a degenerate box instead.
const probe = createProbe();
function extents(mode, solo) {
  probe.pose({
    spread: mode === 'apart' && solo < 0 ? 1 : 0,
    slice: mode === 'cut' && solo < 0 ? 0.5 : 0,
    isolated: solo, isolation: solo >= 0 ? 1 : 0
  });
  probe.root.updateMatrixWorld(true);
  const boxes = [], point = new Vector3();
  probe.root.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    const vertices = mesh.geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      boxes.push(new Box3(point.clone(), point.clone()));
    }
  });
  return boxes;
}

test('取景：六种视口下整体、剖视、拆解与各舱段单件都不越界', () => {
  const states = [['whole', -1], ['cut', -1], ['apart', -1], ...catalog.map((_, i) => ['apart', i])];
  assertFramed(exhibit.frame, extents, states);
});

test('取景：单件查看以该舱段在中轴上的位置为旋转中心', () => {
  const area = { left: 0, right: 800, top: 0, bottom: 600 };
  assert.ok(exhibit.frame(area, 'whole', false, -1).pivot.equals(new Vector3()));
  for (const [i, entry] of catalog.entries()) {
    assert.ok(exhibit.frame(area, 'apart', false, i).pivot.equals(new Vector3(entry.x, 0, 0)));
  }
});

test('文案：页面完整渲染，保留舱段用词与星空贴图占位', () => {
  const page = renderPage(exhibit.text);
  assert.ok(!page.includes('{{'));
  assert.ok(page.includes('<title>万有引力号 · 恒星级战舰观测台｜三体档案</title>'));
  assert.ok(page.includes('<img id="sky" alt="" src="SKY_PLATE" draggable="false">'));
  assert.ok(page.includes('舱段目录'));
  assert.ok(page.includes('1500 <span>m</span>'));
  assert.ok(page.includes('<dd id="effect-state"><span>待命</span></dd>'));
  assert.equal(exhibit.catalog.length, 6);
});

test('标注：外部锚点在舰体表面，编号锚点随上半壳抬起', () => {
  for (const { point } of exhibit.anchors.exterior) {
    assert.ok(Math.abs(Math.hypot(point.y, point.z) - HULL_RADIUS) < 1e-9);
  }
  const groups = createProbe().parts;
  const closed = exhibit.anchors.part(0, groups).y;
  groups[0].children[0].position.y = 0.78;
  assert.ok(Math.abs(exhibit.anchors.part(0, groups).y - closed - 0.78) < 1e-9);
  assert.ok(exhibit.anchors.part(1, groups).y < 0 && exhibit.anchors.part(2, groups).y > 0);
});

test('特效：拆解时显示轴向虚线，广播时出现引力波环', () => {
  const root = new Group();
  const update = exhibit.effects({ root, parts: [] });
  const [line, waves] = root.children;
  update({ spread: 1, isolation: 0, effect: 0 }, { solo: -1, time: 0 });
  assert.ok(line.visible && !waves.visible);
  update({ spread: 0, isolation: 0, effect: 1 }, { solo: -1, time: 0 });
  assert.ok(!line.visible && waves.visible);
});
