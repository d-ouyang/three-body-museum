import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import {createProbe} from '../src/model.mjs';

const view = await import('../src/framing.mjs').catch(e => {
  if (e.code === 'ERR_MODULE_NOT_FOUND' && e.url?.endsWith('/src/framing.mjs')) return {};
  throw e;
});

test('竖屏、横屏与桌面：三种默认视角及单件特写均完整入镜', () => {
  assert.equal(typeof view.frame, 'function');
  const probe = createProbe(), point = new Vector3();
  for (const [w,h] of [[320,568],[390,844],[736,414],[1024,768],[1440,900],[1920,850]]) {
    const tall = w/h <= 1.2;
    for (const mode of ['whole','cut','apart']) {
      for (const solo of mode === 'apart' ? [-1,0,1,2,3,4,5] : [-1]) {
        const bounds = tall ? {left:14,right:w-14,top:solo >= 0 ? 72:162,bottom:h-(solo>=0?357:200)} :
          {left:w*.26,right:w*.915,top:64,bottom:h-(h < 530 ? 93 : 175)};
        const { cx,cy,scale,q } = view.frame(bounds,mode,tall,solo);
        assert.ok(scale > 0);
        probe.pose({ spread: mode === 'apart' && solo < 0 ? 1 : 0,
          slice: mode === 'cut' ? .5 : 0, isolated:solo, isolation:solo >= 0 ? 1 : 0 });
        const pivot = solo < 0 ? 0 : probe.parts[solo].position.x;
        probe.root.updateMatrixWorld(true);
        probe.root.traverseVisible(mesh => {
          if (!mesh.isMesh) return;
          const attr = mesh.geometry.attributes.position;
          for (let i = 0; i < attr.count; i += 7) {
            point.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
            point.x -= pivot;
            point.applyQuaternion(q);
            const x = cx + point.x*scale, y = cy - point.y*scale;
            if (x < bounds.left - 1 || y < bounds.top - 1 || x > bounds.right + 1 || y > bounds.bottom + 1)
              assert.fail(`${w}×${h} / ${mode} / ${solo}: 越界点 (${x}, ${y})`);
          }
        });
      }
    }
  }
});
