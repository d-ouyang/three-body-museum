import { Box3, Group, Mesh, Vector3 } from 'three';
import { billboard, branches, ground, leaves, traffic, trunk } from './components.mjs';
import { optics } from './optics.mjs';
import { cutFor } from './layout.mjs';

export { cutFor };

export const catalog = [
  {
    title: '树干', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '罗辑苏醒后才明白：地下城里那些直插穹顶的细长树干，既是支撑地下世界穹顶的支柱，也被用作悬挂城市建筑的基柱。他后来乘树干里的电梯直达地面一层，穿过宽阔的大厅走到地下城中。',
    note: '支撑穹顶、悬挂建筑与树干电梯出自原著；树干的收分、环箍、井道与大厅造型均为同人推演。'
  },
  {
    title: '树枝', tag: '原著 / 推演', digit: '02', travel: [0, 0.38, 0],
    detail: '每根树干上都伸出与其垂直、长短不一的树枝。罗辑站在悬挂叶子的一根枝上，眼前是一条伸向远方的狭长平台。近看时，这些树枝在空中形成错综的桥梁网络，只是所有桥梁的一端都悬空。',
    note: '垂直悬臂、长短不一与一端悬空出自原著；平台宽度、栏杆与枝的层数均为同人推演。'
  },
  {
    title: '悬挂建筑', tag: '原著 / 推演', digit: '03', travel: [0.82, 0.1, 0.42],
    detail: '城市的建筑像叶子似的挂在树枝上，分布显得随意，不同大树上的叶子有疏有密。罗辑后来知道，这里的地址真的就是按树、枝、叶来编排的。一片大叶子就顶得上过去的一幢楼。',
    note: '叶子状悬挂建筑与地址编排出自原著；单元外形、窗带与那片透明叶均为同人推演。开启「城市苏醒」后，窗带上的信息层会依次亮起。'
  },
  {
    title: '空中交通', tag: '原著 / 推演', digit: '04', travel: [-0.86, 0.28, -0.38],
    detail: '护士把看似雨伞的东西背在身后，伞在头顶展开成两个同轴、反向转动的螺旋桨，托着她跃入深渊。更引人注目的是飞行的车流，像海底植物间川流不息的鱼群。后来罗辑得知，飞车并不靠燃油，而是在空间供电场中取电。',
    note: '伞式自行车、圆盘飞车、无线供电与鱼群般的车流出自原著；车的具体造型与停靠位置均为同人推演。'
  },
  {
    title: '信息墙', tag: '原著 / 推演', digit: '05', travel: [0.72, 0.06, 0.64],
    detail: '罗辑与史强走在地下城时，路边草坪上的大广告牌忽然叫出他的名字。史强说，每个人手臂里都有类似身份证的芯片，广告是对着个人播的。病房与住宅的墙壁也能随时变成显示或透明。',
    note: '个人化广告牌与植入识别芯片出自原著；牌面尺寸、立柱与界面均为同人推演。'
  },
  {
    title: '穹顶与广场', tag: '原著 / 推演', digit: '06', travel: [0, -0.48, 0],
    detail: '北京已经迁入地下深处。护士告诉罗辑，天是假的，太阳也是假的，其实是把高空拍下的影像在穹顶上放出来。因为建筑都悬在空中，地面反而十分宽阔，只有间距很远的树干，其间是草地和真正的树林。',
    note: '地下城、投影天空与地面广场出自原著；本页只截取一棵代表巨树及其脚下广场，穹顶弧面与远景树桩均为同人推演。'
  }
];

const builders = [trunk, branches, leaves, traffic, billboard, ground];

function boxOf(built) {
  const box = new Box3();
  for (const geometry of [built.body, built.glass]) {
    if (!geometry) continue;
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox);
  }
  return box;
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => boxOf(build()));
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const built = build();
    const look = finishes.material();
    const body = new Mesh(built.body, look);
    body.userData.index = i;
    part.add(body);
    const looks = [look];
    if (built.glass) {
      const sheen = finishes.glass();
      const glass = new Mesh(built.glass, sheen);
      glass.userData.index = i;
      glass.renderOrder = 3;
      part.add(glass);
      looks.push(sheen);
    }
    const box = boxOf(built);
    part.userData.looks = looks;
    part.userData.center = box.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(box.clone());
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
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
