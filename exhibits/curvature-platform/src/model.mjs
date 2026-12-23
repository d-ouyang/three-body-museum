import { Box3, Group, Mesh, Vector3 } from 'three';
import { chamber, coil, dome, hemisphere, sample, table } from './components.mjs';
import { HAIR, cutFor } from './layout.mjs';
import { optics } from './optics.mjs';

export { cutFor };

export const catalog = [
  {
    title: '能量汇聚半球', tag: '原著 / 推演', digit: '01', travel: [0, -0.14, 0],
    detail: '程心走进实验室时，大厅中央只剩一台机器。它很像公元世纪托卡马克装置的缩小版：主体是一个密封半球，球面上插着许多粗细不等的管道，全都指向看不见的球心，使机器看上去像半个布满触角的水雷。机器启动后，几根管道发出红炽的光，却没有热量溢出，只听见低沉的嗡嗡声。',
    note: '半球、触角管道与红炽发光是原著设定；内腔、底座环与管道根数均为同人推演。开启左下角「曲率实验」，部分管道会转成红炽。'
  },
  {
    title: '黑色金属平台', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '一块黑色金属平台切过半球，构成机器的顶部。与下方密布装置的复杂相比，平台上的布置十分简洁，像一张空桌面，中央只扣着透明罩。',
    note: '黑色金属平台是原著设定；圆台轮廓、加强环与三根支柱为同人推演。'
  },
  {
    title: '透明真空罩', tag: '原著 / 推演', digit: '03', travel: [0, 0.58, 0],
    detail: '平台中央扣着一个透明的半球形罩，直径与下面的复杂半球一样，两者隔着平台构成一个完整的球体，显出透明与密闭、简洁与复杂的对比。维德放头发时，毕云峰掀起过这只罩子。',
    note: '透明半球罩及其与下半球等径是原著设定；罩壁厚度、金属箍与铰链为同人推演。原著没有写这是真空室，展品按实验需要把它表现为真空罩。'
  },
  {
    title: '样本台与头发', tag: '原著设定', digit: '04', travel: [0.2, 0.1, 0.26],
    detail: '透明罩中央有一个小小的金属平台，面积只有几厘米见方，烟盒大小，表面光洁银亮。平台中央有一条红线，把小平面分成相等的两半。维德从程心头上剪下一小截头发，又剪去一半，剩下两三毫米，放到红线一侧。机器停止后，头发已经到了线的另一侧，程心说他们用了半个世纪，让一截三毫米的头发移动了两厘米。',
    note: '小平台、红线、头发样本与两厘米位移是原著设定。真实头发细到几乎看不见，模型按展陈需要放大了样本与行程，便于观察；原著写程心没有看见移动过程，展品把这一瞬间放慢。'
  },
  {
    title: '环日加速器线圈', tag: '原著 / 推演', digit: '05', travel: [0.5, 0.1, -0.18],
    detail: '接近星环城时，程心看到一个光洁的金属圆环。曹彬说明：这只是环日加速器的一个加速线圈，这样的线圈有三千二百个，在木星轨道上环绕太阳；被加速的粒子从环中间穿过，飞向下一个线圈。程心目测环的直径大约两百米，环箍约五十米粗。环日加速器后来也为曲率驱动的基础研究提供条件。',
    note: '线圈数量、布置与粒子从环中穿过是原著设定；直径与厚度是程心的目测。展品只取一段线圈作为时代背景，支架与截取方式为同人推演。馆内星环城展品会完整表现城市与加速器的关系。'
  },
  {
    title: '实验舱与控制窗口', tag: '原著 / 推演', digit: '06', travel: [-0.48, -0.16, 0.18],
    detail: '实验在标有“工程院基础技术021”的实验室里进行。这是一间没有窗户的智子屏蔽大厅，空气里有熟悉的静电味道。不久前这里还布满仪器，现在设备被匆忙堆到墙边，空出中央场地。毕云峰在空中打开一个控制窗口，启动了机器。',
    note: '屏蔽大厅、墙边堆放的设备与空中控制窗口是原著设定；地面圆盘、仪器箱外形与窗口画面为同人推演。'
  }
];

const builders = [hemisphere, table, dome, sample, coil, chamber];

let assembled;
function union(pieces) {
  const box = new Box3();
  for (const { geometry } of pieces) {
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox);
  }
  return box;
}
export function bounds() {
  if (!assembled) assembled = builders.map((build, i) => {
    const pieces = build();
    const box = union(pieces);
    for (const { geometry } of pieces) geometry.dispose();
    if (i === 3) box.max.x += HAIR.travel;
    return box;
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const hairs = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const pieces = build();
    const looks = [];
    for (const piece of pieces) {
      const look = piece.look === 'glass' ? finishes.glass() : finishes.material();
      const node = new Mesh(piece.geometry, look);
      node.userData.index = i;
      if (piece.look === 'glass') node.renderOrder = 2;
      if (piece.role === 'hair') hairs.push(node);
      looks.push(look);
      part.add(node);
    }
    const box = union(pieces);
    if (i === 3) box.max.x += HAIR.travel;
    part.userData.looks = looks;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes.map(box => box.clone());
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.warp.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    for (const hair of hairs) hair.position.set(HAIR.travel * effect, 0, 0);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      part.userData.cut = cut;
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(part.userData.travel, spread);
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined || !hit.object.visible) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, finishes };
}
