import { Box3, Group, Mesh, Vector3 } from 'three';
import { boat, debris, echoes, ecosphere, ring, windows } from './components.mjs';
import { optics } from './optics.mjs';
import { CUT } from './layout.mjs';

export const catalog = [
  {
    title: '魔戒环箍', tag: '原著设定', digit: '01', travel: [0, 0, 0],
    detail: '两舰的望远镜在四维碎块里发现的圆环状物体，原著估计它的三维直径在八十至一百千米左右，环箍直径约二十千米，像一只太空魔戒。它处在四维空间却没有三维展开、内部完全不可见——这是人们第一次见到的四维实体。远看金黄，近看是暗铜色，那些电路般的精细线条其实是碰撞留下的擦痕。',
    note: '暗铜色、擦痕与缓慢自转出自原著；环箍粗细比例按原著估计折算，擦痕的具体纹样为同人推演。剖开后的层叠截面只是“深度”的示意。'
  },
  {
    title: '四维叠影', tag: '原著 / 推演', digit: '02', travel: [0, 0, 1],
    detail: '原著写道：在来自三维世界的眼光中，“魔戒”不是一个，而是无数个“魔戒”的叠加，纳须弥于芥子。本页把这种观感画成一摞沿轴向排开、逐层变细的半透明环——仿佛沿着看不见的第四个方向，一片片取出的三维截面。',
    note: '“无数个叠加”的观感出自原著；用轴向排列的截面来表现它，是同人推演的可视化手法。'
  },
  {
    title: '探险太空艇', tag: '原著 / 推演', digit: '03', travel: [0.15, -1.45, 0.4],
    detail: '关一帆、卓文与韦斯特医生驾驶一艘太空艇从翘曲点进入四维，前往“魔戒”。艇尾的小型聚变火球随功率增加由暗红变为幽蓝。临近时“魔戒”突然顶天立地地出现在前方，卓文紧急转向，让太空艇从圆环中穿过，然后返回，悬停在圆心附近。',
    note: '太空艇的形状、尺寸与布置原著未写，为同人推演；比例被大大放大，以便与环箍同框。'
  },
  {
    title: '质数点阵窗', tag: '原著 / 推演', digit: '04', travel: [0.1, 1.25, 0.35],
    detail: '卓文用中频电波发出一幅点阵问候图：六行点组成质数数列 2、3、5、7、11、13。应答立刻出现——一幅点阵大了许多的图，把数列接了下去：17、19、23、29、31、37。左窗（青色）是人类的问候，右窗（琥珀色）是“魔戒”的回答。',
    note: '两组质数与点阵形式出自原著；原著中信息窗口浮在艇舱内，本页把它们画在舱外并排展示，窗口样式为同人推演。'
  },
  {
    title: '生态球', tag: '原著 / 推演', digit: '05', travel: [-0.75, -1.25, 0.4],
    detail: '关一帆随身带着的小生态球，比拳头稍大，玻璃球里一条小鱼、几片海藻，是一个精心设计的封闭生态系统。“魔戒”说它喜欢鱼，关一帆便打开舱盖，把生态球朝“魔戒”扔了过去。二十多天后“魔戒”跌入三维，这份礼物也随之毁灭。',
    note: '生态球的大小与内容出自原著；本页大幅放大，并画在飞向环箍的途中。底砂与海藻的具体形态为同人推演。'
  },
  {
    title: '碎块深处的残骸', tag: '原著 / 推演', digit: '06', travel: [0, 0, 0.5],
    detail: '望远镜在四维碎块深处还看到十几个能分辨形状的物体——金字塔形、十字形、多面体框架，以及各种不规则的组合体，更远处还有上百个点状物。它们没有活动迹象，也不发出信号，都是封闭的四维实体。“魔戒”说，它们大部分是墓地，不久后都要成为墓地。',
    note: '残骸的种类出自原著；各自的尺寸、姿态与距离原著未写，均为同人推演。'
  }
];

const builders = [ring, echoes, boat, windows, ecosphere, debris];

export function cutFor(slice) {
  return slice < 0.0001 ? 9 : CUT.front - slice * CUT.depth;
}

function boxOf(built) {
  const box = new Box3();
  for (const geometry of [built.solid, built.glass]) {
    if (!geometry) continue;
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox);
  }
  return box;
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const built = build();
    const box = boxOf(built);
    for (const g of Object.values(built)) g.dispose();
    return box;
  });
  return assembled;
}

// The hoop shrinks and its echoes fold into it as the fragment collapses.
export const SHRINK = 0.42;

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const built = build();
    const looks = [];
    for (const [key, geometry] of Object.entries(built)) {
      const look = finishes.material({ veil: key === 'glass' });
      const body = new Mesh(geometry, look);
      body.userData.index = i;
      if (key === 'glass') body.renderOrder = 1;
      part.add(body);
      looks.push(look);
    }
    const box = boxOf(built);
    part.userData.looks = looks;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box);
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const [hoop] = parts[0].children, [echo] = parts[1].children;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.collapse.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    finishes.fade.value = 1 - 0.75 * effect;
    const cut = finishes.cutZ.value = cutFor(slice);
    const spin = steady ? 0 : time * 0.035;
    const s = 1 - SHRINK * effect;
    hoop.scale.setScalar(s);
    hoop.rotation.z = spin;
    echo.scale.set(s, s, s * (1 - 0.9 * effect));
    echo.rotation.z = -spin * 0.6;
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

  // Only part meshes carry userData.index; effect meshes hung on the groups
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ };
}
