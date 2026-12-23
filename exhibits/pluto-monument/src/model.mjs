import { Group, Mesh, Vector3 } from 'three';
import { ground, lamps, monolithBody, monolithDoor, ramp, seat, tunnel } from './components.mjs';
import { optics } from './optics.mjs';
import { MONO } from './layout.mjs';

export const catalog = [
  {
    title: '黑色方碑', tag: '原著 / 推演', digit: '01', travel: [0, 1.0, 0],
    detail: '白色大地上唯一的突起物，一块诡异简洁的黑色长方体，走近了仰望，像星空被挖空了一大块。碑下方伸出一只约一米直径的金属手动转轮，上方用白线画着转动方向和两扇门的示意图，没有一个字。转动轮子，方碑上会慢慢滑开一扇大门。',
    note: '方碑的比例、门的位置与碑内过渡舱的布局为同人推演。原著里程心觉得它“有些熟悉”，AA 则说这些提示“好像不是给人看的”。'
  },
  {
    title: '“球”字之点：着陆场与箭头', tag: '原著 / 推演', digit: '02', travel: [0, 0.45, 0],
    detail: '冥王星蓝黑相间的大地上刻着“地球文明”四个白色巨字，每个字都能容下一座大城市，后面还有几行古文字写的同样四个字，却没有“博物馆”三个字。星环号降落的着陆场，正是“球”字右上的那个点：一片洁白，留着许多飞行器起降的灼痕。地面上一排排箭头呈放射状会聚到方碑。',
    note: '这里只截取了“点”中的一小块地表；白色冰原的轮廓、相邻笔画的走向、箭头的样式与颜色均为同人推演。'
  },
  {
    title: '过渡舱与坡道', tag: '原著 / 推演', digit: '03', travel: [-0.4, -0.25, 0],
    detail: '方碑大门后是一个扁狭的过渡舱，两道门都靠手动轮开关，舱顶有一盏昏暗的小灯。第二道门后，一条近四十五度的光滑坡道通向地下深处，没有台阶，也没有电梯——这座建筑按地质纪年设计，电梯时间长了会坏。',
    note: '过渡舱与坡道的截面形状、长度和小灯的间距为同人推演。'
  },
  {
    title: '刻字石壁隧洞', tag: '原著 / 推演', digit: '04', travel: [0.25, -0.6, 0],
    detail: '博物馆的主体是一条高大的隧洞，洞壁上密密麻麻刻满了约一厘米见方的字和浮雕：从一对男女的浮雕开始，接着是象形文字、楔形文字、大篆写的《诗经》、古希腊哲学的拉丁文片段……研究的结论是，要把信息保存一亿年，唯一可行的办法是“把字刻在石头上”。',
    note: '隧洞的拱形截面、浮雕的位置与刻字的排布为同人推演；洞壁可能经过金属注入处理，原著对此也只是推测。'
  },
  {
    title: '擎火炬之手的十万年灯', tag: '原著 / 推演', digit: '05', travel: [-0.05, 0.05, 1.1],
    detail: '洞壁上伸出一只只擎着火炬的手，造型来自先贤祠卢梭墓。灯体笨重得像古代的探照灯，光却只比烛光稍亮；它没有灯丝也没有激发气体，能连续亮十万年。背后专门为它供电的部分更大，像一座发电厂。',
    note: '灯的数量、手臂姿态、供电导管与隧洞尽头的机房位置均为同人推演。可以开启左下角的「十万年灯」。'
  },
  {
    title: '守墓人的座位', tag: '同人推演', digit: '06', travel: [0.35, -0.95, 1.2],
    detail: '快两百岁的罗辑白发白须，穿中式白色长衫，拄着拐杖，常在隧洞里散步，对着浮雕想那些丢失的历史机遇。这里设想他在洞壁边有一把石椅：椅上叠着长衫，石几上一只茶杯，拐杖斜倚在扶手旁。',
    note: '原著没有写罗辑的座位，石椅、石几与茶杯均为同人推演；白色长衫与拐杖取自原著对罗辑的描写。'
  }
];

const builders = [monolithBody, ground, ramp, tunnel, lamps, seat];

// The section plane sweeps from in front of the ground (z = 0.9) to behind
// it and passes the tunnel axis exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 0.9 - slice * 1.8;
}

let assembled;
export function bounds() {
  if (!assembled) assembled = builders.map(build => {
    const geometry = build();
    geometry.computeBoundingBox();
    const box = geometry.boundingBox.clone();
    geometry.dispose();
    return box;
  });
  return assembled;
}

export function createProbe() {
  const root = new Group();
  const finishes = optics();
  const boxes = [];
  let door;
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    geometry.computeBoundingBox();
    const look = finishes.material();
    const body = new Mesh(geometry, look);
    body.userData.index = i;
    part.add(body);
    const box = geometry.boundingBox.clone();
    if (i === 0) {
      door = new Mesh(monolithDoor(), look);
      door.userData.index = 0;
      part.add(door);
    }
    part.userData.looks = [look];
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
    finishes.lamp.value = effect;
    finishes.steady.value = steady ? 1 : 0;
    const cut = finishes.cutZ.value = cutFor(slice);
    door.position.x = MONO.slide * effect;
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
  return { root, parts, boxes, pose, pick, section: finishes.cutZ, door };
}

