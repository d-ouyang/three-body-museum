import { Box3, Group, LineSegments, Mesh, Points, Vector3 } from 'three';
import { cabinet, chair, clamp, desk, holo, hood } from './components.mjs';
import { CLAMP, HOLO, cutFor } from './layout.mjs';
import { optics } from './optics.mjs';

export { cutFor };

export const catalog = [
  {
    title: '扫描罩', tag: '原著 / 推演', digit: '01', travel: [0, 0.6, -0.04],
    detail: '原著里，受试者的头部置于一个金属罩中，解析摄像机对大脑的大量截面同时做动态扫描。思想钢印正是在一次“强化扫描”中被偶然发现的：为提高精度，扫描在判断思维点的小范围内加大了辐射与电磁场强度，结果直接改写了判断。信念中心里，自愿者要“坐到思想钢印的扫描器下”。',
    note: '朝面部开口的罩形、主扫描环、罩面三道扫描带与 C 形立柱均为同人推演，原著没有给出扫描器的外形与尺寸。开启左下角「打上钢印」，扫描环与扫描带会亮起。'
  },
  {
    title: '头部定位装置', tag: '原著 / 推演', digit: '02', travel: [0, 0.22, 0.5],
    detail: '三次确认都得到肯定回答后，一个定位装置缓缓合拢，固定住自愿者的头部；操作完成后，定位装置分离，自愿者起身离开。整个过程十分快捷。',
    note: '两只可伸缩的太阳穴托垫、额带与罩内套筒的构造均为同人推演。开启「打上钢印」时托垫合拢。'
  },
  {
    title: '受术座椅', tag: '原著 / 推演', digit: '03', travel: [0, 0, 0],
    detail: '按行星防御理事会的决议，信念中心只对各国太空军成员开放，且必须完全自愿：使用者本人打开信念簿、本人按下按钮；如果一次同来五人以上，监督组还要开审查会，确认其中无人被胁迫。一周之内，就有一百多名太空军成员在这里获得了胜利信念。',
    note: '原著只写自愿者坐在扫描器下。后倾座椅、头枕、腿托与圆形基座为同人推演。'
  },
  {
    title: '命题平台与信念簿', tag: '原著 / 推演', digit: '04', travel: [0.12, 0, 0.45],
    detail: '自愿者面前有一个小平台，信念簿放在上面，右下角有一个红色按钮。信念簿是精致的红色大纸夹，黑色天鹅绒衬面上用金字镌刻着信念碑上的胜利信念；为了安全可靠，命题不用显示屏，而用这种原始的方法呈现。三次确认后按钮发出红光；默读命题、按下按钮，它转为绿光，约半分钟后熄灭，操作完成。',
    note: '小平台、信念簿、右下角的红色按钮与红光转绿光是原著设定；立柱、回转臂与台面形状为同人推演。命题只允许这一个，改动一个字都是犯罪。'
  },
  {
    title: '全息脑云', tag: '原著 / 推演', digit: '05', travel: [0.45, 0, 0],
    detail: '山杉惠子曾带希恩斯走进超级计算机的全息显示器：解析摄像机拍下的大脑被“蒸发”成一团雾，每颗发光的微粒就是一个神经元，细细的触须把它们连成一张网。研究中，每识别出一个判断思维点，计算机就在云图上用闪烁的红光标出来。',
    note: '原著中这是一座人可以走进去的大型全息显示器；把它缩成操作台旁的投影基座、以及“锁定区域变色”的表现均为同人推演。原著说判断思维并不产生于特定位置，图中被锁定的位置只是示意。'
  },
  {
    title: '控制机柜', tag: '同人推演', digit: '06', travel: [-0.4, 0, 0],
    detail: '设想中的操作与监控终端：显示扫描参数、三次确认的进度与“操作完成”提示。原著提到，从浩瀚的神经元网络中检索判断思维的模式，计算量比在星海中定位恒星还大几个数量级，只有最新的超级计算机才能做到；操作全程还有十人监督小组在场。',
    note: '机柜的外形、屏幕与指示灯布置均为同人推演。'
  }
];

const builders = [hood, clamp, chair, desk, holo, cabinet];
const unpickable = () => {};

let assembled;
function union(pieces) {
  const box = new Box3();
  for (const { geometry } of pieces) {
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox);
  }
  return box;
}
// Assembled bounding boxes, built once and shared by framing.
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const pieces = build();
    const box = union(pieces);
    for (const { geometry } of pieces) geometry.dispose();
    return box;
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const movers = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const pieces = build();
    const looks = [];
    for (const piece of pieces) {
      let node;
      if (piece.look === 'points' || piece.look === 'lines') {
        const look = finishes.cloud(piece.look === 'points');
        node = piece.look === 'points' ? new Points(piece.geometry, look) : new LineSegments(piece.geometry, look);
        node.raycast = unpickable;
        node.renderOrder = 3;
        looks.push(look);
      } else if (piece.look === 'beam') {
        const top = HOLO.pedestal;
        piece.geometry.computeBoundingBox();
        const look = finishes.beam(top, piece.geometry.boundingBox.max.y - top);
        node = new Mesh(piece.geometry, look);
        node.raycast = unpickable;
        node.renderOrder = 2;
        looks.push(look);
      } else {
        const look = piece.look === 'hull' ? finishes.hull() : finishes.material();
        node = new Mesh(piece.geometry, look);
        node.userData.index = i;
        if (piece.look === 'hull') node.renderOrder = 2;
        looks.push(look);
      }
      if (piece.role) {
        node.userData.role = piece.role;
        node.userData.side = piece.side ?? 0;
        movers.push(node);
      }
      part.add(node);
    }
    const box = union(pieces);
    part.userData.looks = looks;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes.map(box => box.clone());
  const test = new Vector3();
  const reach = CLAMP.open - CLAMP.shut;

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.stamp.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    // The positioning device rests open and closes on the head while stamping.
    const open = 1 - effect;
    for (const node of movers) {
      if (node.userData.role === 'band') node.position.set(0, 0.035 * open, 0.055 * open);
      else node.position.set(node.userData.side * reach * open, 0, 0);
    }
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

  // Only part meshes carry userData.index; the cloud, beam and effect meshes
  // are skipped, as are hits in front of the section plane.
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
