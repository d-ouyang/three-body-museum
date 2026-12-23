import { Box3, Group, Mesh, Vector3 } from 'three';
import { hull, lamps, seat, sophon, stand, windowPane } from './components.mjs';
import { optics } from './optics.mjs';
import { cutFor } from './layout.mjs';

export { cutFor };

export const catalog = [
  {
    title: '球形舱体', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '会面时程心坐在一艘太空艇里，抵达地日拉格朗日点后，太空艇成为太阳的卫星，与地球同步运行。后来她看见这艘艇是球形的。这里把后舱做成厚壁半球，舱内留出承台与对接舱盖。',
    note: '球形太空艇与拉格朗日点出自原著；舱壁厚度、承台、舱盖与灯带均为同人推演。'
  },
  {
    title: '透明舷窗', tag: '原著 / 推演', digit: '02', travel: [0.5, 0.42, 0.2],
    detail: '会面结束时，程心看到太空艇对着智子的这一半是全透明的，看上去像一个精致的圆形项链挂件，自己就是绘在这个小圆盘上的肖像。透明的一半朝向智子球体，舱内的人可以与几光年外的影像对视。',
    note: '对着智子的一半全透明出自原著；玻璃厚度、赤道框与装配方式为同人推演。'
  },
  {
    title: '智子显示球', tag: '原著 / 推演', digit: '03', travel: [0.7, 0.18, 0],
    detail: '不远处的太空中，一个智子低维展开，直径有三四米，距太空艇只有几米远。球面先是全反射镜面，映出太空艇和艇中的人；随后变得半透明，浮起白噪声，几分钟后出现清晰影像：金色麦田、黑土、铁锹与草帽，以及乱麻般的管道天空。',
    note: '智子展开成球体、镜面、白噪声与麦田影像出自原著；展台尺度上的球体大小与表面绘制为同人推演。开启左下角「通话」可看到影像渐显。'
  },
  {
    title: '舷窗三色灯', tag: '原著设定', digit: '04', travel: [0.35, 0.62, 0.15],
    detail: '舷窗上贴着三盏灯。绿灯亮起表示可以交谈；黄灯亮起是警告，会面中黄灯曾三次亮起；会面结束后红灯随时可能亮起，表示谈话内容未通过审核。程心靠这些灯判断自己是否还活在许可的话语里。',
    note: '三盏灯及其含义出自原著；灯座外形为展示需要补全。通话时绿灯亮起，黄灯按警告节奏闪过，红灯保持熄灭。'
  },
  {
    title: '乘员座椅', tag: '同人推演', digit: '05', travel: [-0.88, 0.42, -0.2],
    detail: '原著没有描写太空艇里的座椅。这里放一把面向智子的座椅，上面是身着雪白超轻太空服的乘员剪影——原著写到程心在会面结束时看见自己穿着这样的衣服，目光清澈宁静。',
    note: '雪白超轻太空服出自原著；座椅、姿态与剪影均为同人推演。'
  },
  {
    title: '展台', tag: '同人推演', digit: '06', travel: [0, -0.48, 0],
    detail: '博物馆需要把太空艇与智子球固定在同一视野里。展台只是陈列装置，对应原著中两球相距不远、程心几乎被智子球面占据视野的构图，并不暗示太空中真有这样一座平台。',
    note: '展台、托柱与尺度关系均为同人推演。'
  }
];

const builders = [hull, windowPane, sophon, lamps, seat, stand];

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
