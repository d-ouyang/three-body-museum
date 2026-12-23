import { Group, Mesh, Vector3 } from 'three';
import { barrelTube, bay, mirror, panels, screen, shade } from './components.mjs';
import { cutFor } from './layout.mjs';
import { optics } from './optics.mjs';

export { cutFor };

export const catalog = [
  {
    title: '遮光罩', tag: '同人推演', digit: '01', travel: [0.52, 0.1, 0],
    detail: '长筒望远镜要把杂散光挡在视场之外。前方这一截开口圆筒设想为遮光罩：内壁一圈圈消光挡环，口沿可以合上舱门。观测时舱门斜开，镜筒对准远方。',
    note: '原著只写哈勃二号是直径二十多米、长上百米的圆柱体，没有描写遮光罩与舱门。本部件外形均为同人推演。开启「观测舰队」时舱门保持打开。'
  },
  {
    title: '主镜筒', tag: '原著 / 推演', digit: '02', travel: [0, 0, 0],
    detail: '哈勃二号是第二代空间望远镜，镜筒呈圆柱体，要把指向转过近三十度并耗用推进剂。控制室里先看到的是定位系统传回的星空平移，真正的观测图像要等传输处理之后才能看见。',
    note: '圆柱外形来自原著。分段金箍、侧面导星舱、姿态喷口、内壁挡光环与前端次镜支架均为同人推演。模型压缩了长径比，以免镜筒细成一条线。'
  },
  {
    title: '组合主镜', tag: '原著 / 推演', digit: '03', travel: [0.06, 0.82, -0.38],
    detail: '主镜直径由哈勃空间望远镜的较小口径扩大到二十一米，观测能力提高了五十倍。镜片在地面制造，再经多次发射送上轨道，在国际空间站附近装配成整镜。',
    note: '组合镜与在轨装配是原著设定。六边形镜片的数目为同人推演，并不对应某一真实望远镜的分块方案。次镜装在主镜筒前端，随镜筒一起展示。'
  },
  {
    title: '仪器舱', tag: '同人推演', digit: '04', travel: [-0.46, 0, 0],
    detail: '望远镜要把不同焦距下拍到的大量静态照片传回地面处理。尾部这一舱设想放置相机、导星与数据处理机柜，外侧是散热百叶与对接环。',
    note: '原著没有描写哈勃二号的仪器舱外形与内部。机柜、反作用轮与对接环均为同人推演。'
  },
  {
    title: '太阳能帆板', tag: '同人推演', digit: '05', travel: [0.1, 0, 0.52],
    detail: '空间望远镜需要持续供电。上下两翼矩形帆板铺满深蓝色电池片，中间以金色汇流条相连，由短桁架接到镜筒中段。',
    note: '原著未提及太阳能帆板，整组帆板为同人推演。'
  },
  {
    title: '观测成像屏', tag: '原著 / 推演', digit: '06', travel: [0.34, -0.22, 0.28],
    detail: '望远镜传回的是静态照片，需经处理后才能看见。危机纪元初，军方要求在测试期把指向转向三体世界：行星看不到，三颗恒星只是模模糊糊的三团光晕，旁边却有一片比恒星范围更大、形状不规则的暗痕，放大后像一把只有刷毛的刷子。那是舰队穿过星际尘埃留下的航迹，约有一千根。',
    note: '控制室大屏幕与处理后的静态图像是原著设定。展台上这块独立成像屏、支架与屏幕构图为同人推演。开启「观测舰队」可看到刷子状航迹。'
  }
];

const builders = [shade, barrelTube, mirror, bay, panels, screen];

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
    finishes.clock.value = steady ? 0 : time;
    finishes.effect.value = effect;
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, glow: finishes };
}
