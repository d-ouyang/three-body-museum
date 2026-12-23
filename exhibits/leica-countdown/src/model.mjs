import { Box3, Group, Mesh, Vector3 } from 'three';
import {
  cameraBody, darkroomGear, filmStrip, rangefinderLens, shutterMechanism
} from './components.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '莱卡 M2 机身', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '汪淼使用的是一台 1988 年产的莱卡 M2 型旁轴相机，全机械手动，没有任何电子或自动化功能，绝不可能自行在底片上叠印日期数字。正因它纯粹的机械结构，倒计时的出现才显得格外诡异。',
    note: '原著描写为“1988年产的莱卡M2型相机”（现实中 M2 产于 1958—1967 年，此处依原著设定）。顶盖取景窗、倒片钮与红点徽章为经典旁轴比例推演。'
  },
  {
    title: '50mm 旁轴镜头', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0.62],
    detail: '为了排查是否是相机内部藏了机关，汪淼将镜头卸下，拆开相机用放大镜逐一检查机件，未发现任何异常。更令人战栗的是，即便扣上镜头盖拍摄，底片上依然清晰地出现了倒计时。',
    note: '原著仅称其镜头品质卓绝且可拆卸，未写明具体焦段与光学结构；50mm 镜筒、对焦拨杆与双组镜片为同人推演。'
  },
  {
    title: '机械快门与过片机构', tag: '原著 / 推演', digit: '03', travel: [0, 0.72, 0],
    detail: '全机械旁轴相机每拍完一张都必须手动扳动过片扳手，带动齿轮与卷片轴前进一格，同时为焦平面布帘快门上弦。开启「显影」后，可观察快门帘的机械开合。',
    note: '原著提到汪淼教妻子每次拍完都要扳动手柄、并曾拆机检查一尘不染的光洁机件；内部齿轮组与布帘快门布局为同人推演。'
  },
  {
    title: '黑白胶卷条与暗盒', tag: '原著设定', digit: '04', travel: [0.55, 0, 0.22],
    detail: '一卷 36 张黑白胶卷，第一张正中出现白色数字 1200:00:00，随后每张按真实拍摄间隔倒数至 1194:16:37。数字会自动适应背景反差，在第 16 张老墙前的枯树底片上，它甚至竖起并沿深色树身弯曲。',
    note: '画格中的倒计时数字与枯树弯曲形态均依据原著第 6 章描写；开启左下角「显影」可逐帧查看。'
  },
  {
    title: '暗室显影罐与放大镜', tag: '原著 / 推演', digit: '05', travel: [-0.55, 0, -0.15],
    detail: '汪淼家中的暗室由壁橱改造而成，空间狭窄，只亮着一盏晕暗的红灯。他在这里倒入显影液与定影液冲洗胶卷，双手颤抖地举着放大镜沿湿漉漉的底片逐格查看。',
    note: '原著描写了壁橱暗室、红灯、显影液、定影液与放大镜；带螺旋卷片轴的显影罐与台面摆放为同人推演。'
  }
];

const builders = [cameraBody, rangefinderLens, shutterMechanism, filmStrip, darkroomGear];

// Section plane sweeps from in front of the lens (z = 0.64) to behind the tank;
// passes z = 0 at 50 % slice.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.64 - slice * 1.28;
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const geometry = build();
    geometry.computeBoundingBox();
    return geometry.boundingBox.clone();
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    geometry.computeBoundingBox();
    const look = finishes.material();
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    part.add(body);
    part.userData.looks = [look];
    part.userData.center = geometry.boundingBox.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(geometry.boundingBox.clone());
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = time;
    finishes.develop.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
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
      if (hit.object.userData.index === undefined) continue;
      if (cut < 8) {
        hit.object.worldToLocal(test.copy(hit.point));
        if (test.z > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ };
}
