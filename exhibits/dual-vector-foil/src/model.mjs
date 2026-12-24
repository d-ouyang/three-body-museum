import { Group, Mesh, Vector2, Vector3 } from 'three';
import { boat, fieldCage, fieldShell, foil, plane, tentacle } from './components.mjs';
import { optics } from './optics.mjs';
import { BOAT, PLANE, spillRadius } from './layout.mjs';

export const catalog = [
  {
    title: '二向箔', tag: '原著设定', digit: '01', travel: [0.6, 0.24, 0],
    detail: '歌者向长老申请来的清理工具，在他的文明里只是“很普通的东西”。封装状态下它晶莹剔透；抵达太阳系外围时，人类看到的是一张信用卡大小的长方形膜，长 8.5 厘米、宽 5.2 厘米，看不出厚度，自己发出淡淡的白光。它对所有电磁波都透明，抓斗抓不住，太空艇和人手都能从中穿过而毫发无损，像一个纹丝不动的宇宙基准面。',
    note: '形状、尺寸、白光与“没有厚度”均依原著。模型给了它一层发丝般的厚度，只为能被看见和点选，剖视时也不剖开它；表面透出的星点为示意。'
  },
  {
    title: '封装力场', tag: '原著 / 推演', digit: '02', travel: [0, 0.55, 0],
    detail: '白Ice 最后读懂了纸条：它里面“什么都没有”，只是一片二维空间，靠一层封装力场与周围的三维空间隔开。人们观察到的白光与引力波逐渐减弱，其实是力场在蒸发；力场消失、两种空间直接接触的那一刻，三维空间开始向二维跌落。',
    note: '原著只交代了封装力场的存在与蒸发，没有描写它的样子。椭球晶格外壳、晶格节点、两道约束环与两端的场源结均为同人推演；开启「降维打击」时外壳随之黯淡，对应力场蒸发。'
  },
  {
    title: '歌者的力场触角', tag: '原著 / 推演', digit: '03', travel: [-0.45, 0.45, 0],
    detail: '歌者是一颗“种子”上的清理员。他判断弹星者所在的星系结构有死角，用质量点清理不干净，于是要来一块二向箔；随后一边吟唱古老的歌谣，一边用力场触角拿起它，漫不经心地掷向太阳系。',
    note: '原著没有描写力场触角和歌者本身的形态。这条带环节、末端分出三根细指托住封装体的半透明紫色触须为同人推演。'
  },
  {
    title: '监视太空艇', tag: '原著 / 推演', digit: '04', travel: [0.32, 0.72, 0],
    detail: '“启示”号退到远处后，在纸条旁留下一艘太空艇监视，艇上有两名值班人员。纸条的光熄灭一小时后，艇底突然熔开，像放在看不见的热玻璃上的冰激凌一样向四周摊开，化作发出彩光的薄层；逃出的监视员也被拉回那个平面。“启示”号全速逃离，却有过载、无位移——周围的空间正流向平面。',
    note: '原著没有描写这艘太空艇的外形。座舱罩、双发动机舱、侧置机械臂、舱内两个座位均为同人推演；艇底被平面“吃掉”、熔化处发出彩光的方式依照原著描写。'
  },
  {
    title: '二维跌落面', tag: '原著 / 推演', digit: '05', travel: [0, -0.3, 0],
    detail: '这个平面本身看不见，只有落上去的东西才标出它的位置。三维物体一触到它就被二维化：所有细节按互不重叠的原则铺开，面积大得惊人，却没有体积。后来二维化的行星呈现年轮般的环层，整个太阳系成了一幅厚度为零的巨画，在程心眼中与凡·高的《星空》几乎重合。',
    note: '原著中平面没有厚度也没有边界，本模型把它画成边缘渐隐的薄圆盘。盘面上的彩色溅痕、年轮状二维行星与《星空》式旋涡是示意性的同人推演，并非真实比例。'
  }
];

const builders = [foil, fieldCage, tentacle, boat, plane];

// Section plane sweeps from in front of the plane disc (z = 1.5) to behind it
// and passes the boat and the foil exactly at 50 %.
export function cutFor(slice) {
  return slice < 0.0001 ? 9 : 1.5 - slice * 3;
}

// Sink depth of the boat. Off: it just melts at the keel. On: it sinks layer
// by layer on a slow loop, then rewinds; reduced motion holds a fixed depth.
export function sinkFor(effect = 0, time = 0, steady = false) {
  let depth = 0.62;
  if (!steady) {
    const phase = (time / 11) % 1;
    depth = phase < 0.86 ? phase / 0.86 : 1 - (phase - 0.86) / 0.14;
    depth = depth * depth * (3 - 2 * depth);
  }
  return BOAT.rest + (BOAT.deep - BOAT.rest) * depth * effect;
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
  const splash = new Vector2(...PLANE.splash);
  const looks = [
    [finishes.foil()],
    [finishes.kit(), finishes.shell(0), finishes.shell(1)],
    [finishes.kit(), finishes.veil()],
    [finishes.kit(true)],
    [finishes.plane(splash)]
  ];
  const parts = builders.map((build, i) => {
    const part = new Group();
    part.name = catalog[i].title;
    const geometry = build();
    geometry.computeBoundingBox();
    const body = new Mesh(geometry, looks[i][0]);
    body.userData.index = i;
    part.add(body);
    if (i === 1) {
      for (const layer of [0, 1]) {
        const shell = new Mesh(fieldShell(layer), looks[i][layer + 1]);
        shell.userData.index = i;
        shell.renderOrder = 2 + layer;
        part.add(shell);
      }
    }
    if (i === 2) {
      const center = geometry.boundingBox.getCenter(new Vector3());
      const sheathGeometry = geometry.clone().translate(-center.x, -center.y, -center.z)
        .scale(1.045, 1.045, 1.045).translate(center.x, center.y, center.z);
      const sheath = new Mesh(sheathGeometry, looks[i][1]);
      sheath.userData.index = i;
      sheath.renderOrder = 2;
      part.add(sheath);
    }
    if (i === 4) body.renderOrder = 1;
    part.userData.looks = looks[i];
    part.userData.center = geometry.boundingBox.getCenter(new Vector3());
    part.userData.travel = new Vector3(...catalog[i].travel);
    boxes.push(geometry.boundingBox.clone());
    root.add(part);
    return part;
  });
  assembled ??= boxes;
  const [foilLook] = looks[0];
  const shellLooks = looks[1].slice(1);
  const [, tentacleVeil] = looks[2];
  const [boatLook] = looks[3];
  const [planeLook] = looks[4];
  const hull = parts[3].children[0];
  const test = new Vector3();

  function pose({
    spread = 0, slice = 0, effect = 0, time = 0, steady = false,
    selected = -1, hover = -1, isolated = -1, isolation = 0
  } = {}) {
    finishes.clock.value = steady ? 0 : time;
    const cut = finishes.cutZ.value = cutFor(slice);
    const sink = sinkFor(effect, time, steady);
    hull.position.y = -sink;
    boatLook.uniforms.sink.value = sink;
    parts[3].userData.sink = sink;
    const progress = Math.min(1, Math.max(0, (sink - BOAT.rest) / (BOAT.deep - BOAT.rest)));
    finishes.decay.value = progress;
    boatLook.uniforms.effect.value = effect;
    planeLook.uniforms.spill.value = spillRadius(sink);
    planeLook.uniforms.flow.value = steady ? 0 : effect;
    for (const look of shellLooks) look.uniforms.strength.value = 1 - 0.78 * progress;
    tentacleVeil.uniforms.strength.value = 1 - 0.55 * progress;
    foilLook.uniforms.glow.value = 1 - 0.48 * progress;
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

  // Mirrors the shaders: hits in front of the section plane (except on the
  // uncut foil), the part of the boat already below the plane, and the
  // plane's faded rim are skipped.
  // Effect meshes carry no userData.index and are ignored.
  function pick(ray) {
    const cut = finishes.cutZ.value;
    const hits = ray.intersectObjects(parts.filter(part => part.visible), true);
    for (const hit of hits) {
      const index = hit.object.userData.index;
      if (index === undefined || !hit.object.visible) continue;
      hit.object.worldToLocal(test.copy(hit.point));
      if (cut < 8 && index !== 0 && test.z > cut + 1e-5) continue;
      if (index === 3 && test.y - boatLook.uniforms.sink.value < 0) continue;
      if (index === 4 && Math.hypot(test.x, test.z) > PLANE.fade[1] - 0.04) continue;
      return index;
    }
    return -1;
  }

  pose();
  return { root, parts, boxes, pose, pick, section: finishes.cutZ };
}

