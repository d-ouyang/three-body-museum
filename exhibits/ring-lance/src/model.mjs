import { Box3, Group, Mesh, Vector3 } from 'three';
import {
  coreInner, coreShell, driveInner, driveShell, fins, lanceInner, lanceShell, pearls, ringArray
} from './components.mjs';
import { TRAVEL } from './layout.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '中央环阵', tag: '同人重制', digit: '01', travel: new Vector3(...TRAVEL[0]),
    detail: '环阵是这艘亚洲舰队战舰最醒目的识别特征：直径接近全舰三分之一的主环悬在球形核心之外，由六根辐条与核心承力环相连，内缘排布二十四组能量节点，外缘是分段装甲带。官方名册三视图里，环体与核心球之间留着大片空隙。',
    note: '主环直径、辐条数量、节点灯与面板分缝均按官方三视图简化推演；环体在拆解时保持静止，便于对照其余舱段。'
  },
  {
    title: '球形核心舱', tag: '同人重制', digit: '02', travel: new Vector3(...TRAVEL[1]),
    detail: '核心球位于主环正中，外覆镜面合金装甲，经前后两段承力颈分别连接前矛与后部舱段。这里推演为全舰的指挥与聚变核心：球壳内是一圈控制台、中央聚变火炬与两道承力环。',
    note: '球径、舷窗、观测罩与内部布置为同人推演。剖视时径向楔形切开会掀开球壳，露出核心与指挥台；拆解时核心舱向上抬起。'
  },
  {
    title: '前矛主炮组', tag: '同人重制', digit: '03', travel: new Vector3(...TRAVEL[2]),
    detail: '自核心向前伸出的长矛是全舰最长的舱段：白陶瓷复合装甲包覆主梁，三条带电导轨从承力箍一直伸到矛尖，后方两条细探针负责前向传感。这正是官方对亚洲舰队“前伸长矛、镜面银灰”设定在作品里的体现。',
    note: '主梁分段、三条导轨、探针与炮口形制均为简化推演，官方三视图并未说明其作战用途。开启「光矛充能」后能量会沿导轨流向矛尖。'
  },
  {
    title: '球形贮舱群', tag: '同人重制', digit: '04', travel: new Vector3(...TRAVEL[3]),
    detail: '核心后方簇拥着六只镜面球形贮舱，像串珠一样沿中轴两侧错落排布，以红色识别环与短接管连到中央脊管。可以设想为聚变燃料、推进剂与维生储备的储存单元，对应亚洲舰队“后部球形模块”的特征。',
    note: '球体数量、大小与排布按三视图简化推演；官方与原著均未说明各球形模块的真实用途。拆解时贮舱群沿中轴向后退出。'
  },
  {
    title: '聚合推进舱', tag: '同人重制', digit: '05', travel: new Vector3(...TRAVEL[4]),
    detail: '舰尾的切面舱体包着四台主推进器，蓝色喷口在尾部呈方形排布，外侧两台游标推进器用于姿态微调；背部的白色复合装甲罩保护着反应堆与燃料回路。',
    note: '舱体切面、喷口数量、装甲罩与内部回路为同人推演。拆解时整个推进舱向后脱离；关闭「光矛充能」时可以看到喷口的待机蓝焰。'
  },
  {
    title: '散热稳定翼', tag: '同人重制', digit: '06', travel: new Vector3(...TRAVEL[5]),
    detail: '四片后掠的稳定翼从贮舱群四周伸出，表面布置散热肋条与红色翼尖，既为高能设备排热，也让修长的舰身在推进时有可用的姿态控制面。',
    note: '翼片数量、角度与用途为同人推演；拆解时整组翼片向下脱离。'
  }
];

const builders = [
  () => [{ geometry: ringArray(), cut: true }],
  () => [{ geometry: coreShell(), cut: true }, { geometry: coreInner(), cut: false }],
  () => [{ geometry: lanceShell(), cut: true }, { geometry: lanceInner(), cut: false }],
  () => [{ geometry: pearls(), cut: false }],
  () => [{ geometry: driveShell(), cut: true }, { geometry: driveInner(), cut: false }],
  () => [{ geometry: fins(), cut: true }]
];

// Cosine of the radial wedge: 1 is closed, 0 at 50 % opens the viewer half.
export function cutFor(slice) {
  return slice < 0.0001 ? 1 : Math.cos(Math.PI * slice);
}

let assembled;
export function bounds() {
  if (!assembled) {
    assembled = builders.map(builder => {
      const box = new Box3();
      for (const { geometry } of builder()) {
        geometry.computeBoundingBox();
        box.union(geometry.boundingBox);
      }
      return box;
    });
  }
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = bounds().map(box => box.clone());
  const local = new Vector3();

  const parts = builders.map((builder, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const looks = [];
    let shellLook = null, solidLook = null;
    for (const { geometry, cut } of builder()) {
      const look = cut
        ? (shellLook ??= finishes.material(true))
        : (solidLook ??= finishes.material(false));
      if (!looks.includes(look)) looks.push(look);
      const body = new Mesh(geometry, look);
      body.userData.index = i;
      if (cut) body.userData.cutShell = true;
      part.add(body);
    }
    part.userData.looks = looks;
    part.userData.center = boxes[i].getCenter(new Vector3());
    root.add(part);
    return part;
  });

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    finishes.emission.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    finishes.cut.value = cutFor(slice);
    finishes.spread.value = spread;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const other = isolated !== -1 && isolated !== i;
      const scale = other ? Math.max(0.0001, 1 - isolation) : 1;
      part.scale.setScalar(scale);
      part.position.copy(part.userData.center).multiplyScalar(1 - scale)
        .addScaledVector(catalog[i].travel, spread);
      part.visible = !(other && isolation > 0.997);
      const glow = selected === i && isolation < 0.05 ? 1 : hover === i ? 0.46 : 0;
      for (const look of part.userData.looks) look.uniforms.chosen.value = glow;
    }
  }

  // Only unpicked part meshes carry userData.index; hits in front of the
  // radial wedge face are skipped so clicking the opened hull reaches inside.
  function pick(ray) {
    const cut = finishes.cut.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      if (hit.object.userData.index === undefined) continue;
      if (hit.object.userData.cutShell && cut < 0.999) {
        hit.object.worldToLocal(local.copy(hit.point));
        const rho = Math.hypot(local.y, local.z);
        if (rho > 1e-5 && local.z / rho > cut + 1e-5) continue;
      }
      return hit.object.userData.index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, uniforms: finishes.uniforms };
}
