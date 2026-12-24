import { Box3, Group, Mesh, Vector3 } from 'three';
import { cabin, ecology, lander, radiators, reactor, ring } from './components.mjs';
import { optics } from './optics.mjs';

export const catalog = [
  {
    title: '曲率引擎环', tag: '原著 / 推演', digit: '01', travel: [0, 0, 0],
    detail: '星环号采用曲率驱动：改变飞船周围空间的曲率来推动飞船，最终能以光速航行。原著中，曲率驱动航行时会在身后留下航迹——航迹所在的区域，真空中的光速被降低了。这道航迹让光速飞船成了一个极其敏感的问题。',
    note: '原著没有描写星环号的外形。环形引擎、内侧 24 片发射片与三根辐条均为同人推演。可以开启左下角的「曲率驱动」。'
  },
  {
    title: '乘员舱与驾驶舱', tag: '原著 / 推演', digit: '02', travel: [0.8, 0, 0],
    detail: '二维化打击降临太阳系时，程心与 AA 乘星环号以光速逃离，前往 DX3906 星系——那是云天明当年送给程心的星星。后来在那里，程心又与关一帆一同乘坐星环号航行。',
    note: '白陶瓷分段舱壳嵌在引擎环的轮毂中，两把座椅、操纵台、休眠舱、带框舷窗、舱门与舱顶通信天线的布置均为同人推演。'
  },
  {
    title: '生态维生舱', tag: '同人推演', digit: '03', travel: [-0.5, 0, 0],
    detail: '光速航行对船上的人来说转瞬即逝，但加速前的准备、抵达后的停留与行星间的往返，都需要可靠的生命维持。这里设想为一座小型闭合生态舱：中央水柱循环用水，环绕的种植架提供食物和氧气。',
    note: '原著没有描写星环号的生态系统，整个舱段为同人推演。'
  },
  {
    title: '聚变动力舱', tag: '同人推演', digit: '04', travel: [-0.95, 0, 0],
    detail: '在《死神永生》的年代，核聚变早已是太空舰船的常规动力。这里设想一座托卡马克聚变环为全船供能，并驱动舰尾喷管完成亚光速的常规推进与姿态调整。',
    note: '曲率驱动的能量来源原著未作说明，聚变环、燃料球罐与喷管均为同人推演。关闭「曲率驱动」时可以看到常规推进尾焰。'
  },
  {
    title: '辐射散热翼', tag: '同人推演', digit: '05', travel: [-1.4, 0, 0],
    detail: '聚变反应与曲率引擎都会产生大量废热，而在真空中只能靠辐射散热。四片后掠的淡金色翼板呈 X 形展开，表面排布热管，把热量以红外辐射的形式散入太空。',
    note: '翼板的数量、形状与颜色均为同人推演。'
  },
  {
    title: '穿梭着陆艇', tag: '同人推演', digit: '06', travel: [-0.5, -0.55, 0],
    detail: '挂在生态舱腹部的一艘扁平升力体小艇，设想用于往返行星表面、运送人员与物资；尾部两台小型推进器，前部是座舱罩。',
    note: '原著没有提到星环号搭载穿梭艇，这是为“飞船如何登陆行星”补全的同人推演。'
  }
];

const builders = [ring, cabin, ecology, reactor, radiators, lander];

// Section plane sweeps from in front of the ship (z = 1.12) to behind it and
// passes the spine exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.12 - slice * 2.24;
}

// Assembled bounding boxes, built once and shared by framing.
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
    finishes.warp.value = effect;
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

  // Only part meshes carry userData.index; effect meshes hung on the groups
  // are skipped, as are hits in front of the section plane.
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
