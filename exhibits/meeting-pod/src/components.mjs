import { CylinderGeometry, RingGeometry, Vector3 } from 'three';
import { hemisphere, paint, workshop } from './kit.mjs';
import { LIGHTS, SEAT, SHIP, SOPHON, STAND } from './layout.mjs';

const X = new Vector3(1, 0, 0);
const v = (x, y, z) => new Vector3(x, y, z);

function atShip(geometry) {
  return geometry.translate(0, SHIP.y, 0);
}

// 01 球形舱体：−x 厚壁半球、赤道加固环、舱内承台、后舱盖与舱内灯带
export function hull() {
  const kit = workshop();
  kit.add(atShip(hemisphere(SHIP.outer, 'rear', 48)), paint.hull);
  kit.add(atShip(hemisphere(SHIP.inner, 'rear', 40)), paint.hullIn);
  kit.hoop(v(0, SHIP.y, 0), X, (SHIP.outer + SHIP.inner) / 2, (SHIP.outer - SHIP.inner) / 2, paint.steel, 56, 10);
  kit.hoop(v(0, SHIP.y, 0), X, SHIP.outer + 0.008, 0.016, paint.trim, 56, 8);
  kit.add(new CylinderGeometry(0.34, 0.36, 0.04, 32).rotateZ(Math.PI / 2).translate(-0.02, SEAT.y - 0.08, 0), paint.gun);
  kit.add(new CylinderGeometry(0.12, 0.14, 0.05, 20).rotateZ(Math.PI / 2).translate(-SHIP.outer + 0.02, SHIP.y, 0), paint.steel);
  kit.hoop(v(-0.18, SHIP.y + 0.02, 0), X, SHIP.inner - 0.02, 0.012, paint.cabin, 40, 8);
  kit.box(-0.22, SHIP.y - 0.28, 0, 0.28, 0.03, 0.42, paint.dark);
  return { body: kit.mesh() };
}

// 02 透明舷窗：对着智子的全透明半球与赤道金属框
export function windowPane() {
  const kit = workshop();
  const glass = workshop();
  glass.add(atShip(hemisphere(SHIP.outer + 0.004, 'front', 48)), paint.trim);
  kit.hoop(v(0, SHIP.y, 0), X, SHIP.outer + 0.01, 0.018, paint.steel, 56, 8);
  kit.hoop(v(0.02, SHIP.y, 0), X, SHIP.outer - 0.01, 0.01, paint.gun, 48, 8);
  return { body: kit.mesh(), glass: glass.mesh() };
}

// 03 智子显示球：全反射实心镜面球。表面影像由特效层绘制。
export function sophon() {
  const kit = workshop();
  kit.ball(v(SOPHON.x, SOPHON.y, 0), SOPHON.r, paint.mirror, [1, 1, 1], 48);
  return { body: kit.mesh() };
}

// 04 舷窗三色灯：贴在舷窗上的灯座与绿、黄、红三盏灯
export function lamps() {
  const kit = workshop();
  kit.box(LIGHTS.x, LIGHTS.y, LIGHTS.z, 0.26, 0.09, 0.08, paint.gun);
  kit.ball(v(LIGHTS.x - 0.07, LIGHTS.y, LIGHTS.z + 0.04), 0.034, paint.green, [1, 1, 0.75], 16);
  kit.ball(v(LIGHTS.x, LIGHTS.y, LIGHTS.z + 0.04), 0.034, paint.amber, [1, 1, 0.75], 16);
  kit.ball(v(LIGHTS.x + 0.07, LIGHTS.y, LIGHTS.z + 0.04), 0.034, paint.red, [1, 1, 0.75], 16);
  kit.strut(v(LIGHTS.x - 0.08, LIGHTS.y - 0.02, LIGHTS.z), v(0.5, SHIP.y + 0.16, -0.02), 0.01, paint.steel);
  return { body: kit.mesh() };
}

// 05 乘员座椅：舱内座椅与雪白超轻太空服剪影，面向智子
export function seat() {
  const kit = workshop();
  kit.box(SEAT.x, SEAT.y, SEAT.z, 0.22, 0.05, 0.2, paint.seat);
  kit.box(SEAT.x - 0.1, SEAT.y + 0.16, SEAT.z, 0.04, 0.28, 0.18, paint.seat);
  kit.box(SEAT.x, SEAT.y - 0.1, SEAT.z, 0.06, 0.16, 0.06, paint.gun);
  const s = paint.suit;
  kit.ball(v(SEAT.x + 0.04, SEAT.y + 0.28, SEAT.z), 0.055, s, [1.05, 1, 0.92], 20);
  kit.strut(v(SEAT.x + 0.02, SEAT.y + 0.22, SEAT.z), v(SEAT.x, SEAT.y + 0.16, SEAT.z), 0.028, s);
  kit.ball(v(SEAT.x + 0.02, SEAT.y + 0.1, SEAT.z), 1, s, [0.08, 0.1, 0.07], 18);
  kit.strut(v(SEAT.x + 0.04, SEAT.y + 0.12, SEAT.z + 0.07), v(SEAT.x + 0.16, SEAT.y + 0.08, SEAT.z + 0.04), 0.022, s, 12);
  kit.strut(v(SEAT.x + 0.04, SEAT.y + 0.12, SEAT.z - 0.07), v(SEAT.x + 0.16, SEAT.y + 0.08, SEAT.z - 0.04), 0.022, s, 12);
  kit.strut(v(SEAT.x + 0.04, SEAT.y + 0.04, SEAT.z + 0.04), v(SEAT.x + 0.14, SEAT.y - 0.02, SEAT.z + 0.05), 0.024, s, 12);
  kit.strut(v(SEAT.x + 0.04, SEAT.y + 0.04, SEAT.z - 0.04), v(SEAT.x + 0.14, SEAT.y - 0.02, SEAT.z - 0.05), 0.024, s, 12);
  return { body: kit.mesh() };
}

// 06 展台：托住太空艇与智子球的平台和短柱
export function stand() {
  const kit = workshop();
  const cx = (STAND.x0 + STAND.x1) / 2, sx = STAND.x1 - STAND.x0;
  kit.box(cx, (STAND.top + STAND.bottom) / 2, 0, sx, STAND.top - STAND.bottom, 0.92, paint.stand);
  kit.box(cx, STAND.top + 0.012, 0, sx - 0.06, 0.024, 0.86, paint.steel);
  kit.post(0, 0, STAND.top, SHIP.y - SHIP.outer + 0.02, 0.16, 0.22, paint.gun, 20);
  kit.post(SOPHON.x, 0, STAND.top, SOPHON.y - SOPHON.r + 0.02, 0.1, 0.14, paint.gun, 18);
  kit.add(new RingGeometry(0.2, 0.28, 32).rotateX(-Math.PI / 2).translate(0, STAND.top + 0.02, 0), paint.trim);
  kit.add(new RingGeometry(0.12, 0.18, 28).rotateX(-Math.PI / 2).translate(SOPHON.x, STAND.top + 0.02, 0), paint.trim);
  return { body: kit.mesh() };
}
