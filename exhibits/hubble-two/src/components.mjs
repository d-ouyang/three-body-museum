import { Vector3 } from 'three';
import { paint, workshop } from './kit.mjs';
import { BAY, MIRROR, PANEL, SCREEN, SHADE, TUBE } from './layout.mjs';

export { paint };

const X = new Vector3(1, 0, 0);

// 01 遮光罩：开口圆筒、内壁消光挡光环、铰链舱门（斜开）、口沿金环
export function shade() {
  const { tube, hoop, box, mesh } = workshop();
  tube(SHADE.aft, SHADE.fore, SHADE.rIn, SHADE.rOut, paint.hull, 56);
  hoop(new Vector3(SHADE.fore, 0, 0), X, SHADE.rOut - 0.004, 0.01, paint.gold, 56);
  hoop(new Vector3(SHADE.aft + 0.02, 0, 0), X, SHADE.rOut - 0.002, 0.007, paint.pale, 48);
  for (let x = SHADE.aft + 0.08; x < SHADE.fore - 0.06; x += 0.08) {
    tube(x, x + 0.012, SHADE.rIn - 0.018, SHADE.rIn + 0.002, paint.baffle, 40);
  }
  // Aperture door swung open above the rim, gold-rimmed so it reads as a lid.
  box(SHADE.fore + 0.02, SHADE.rOut + 0.11, 0.02, 0.016, 0.22, 0.22, paint.silver);
  box(SHADE.fore + 0.03, SHADE.rOut + 0.11, 0.02, 0.008, 0.24, 0.24, paint.gold);
  box(SHADE.fore - 0.01, SHADE.rOut + 0.015, 0.02, 0.05, 0.028, 0.05, paint.gun);
  return mesh();
}

// 02 主镜筒：厚壁长筒、分段金箍、内壁挡光环、定位桁与姿态喷口
export function barrelTube() {
  const { tube, hoop, box, barrel, strut, disk, mesh } = workshop();
  tube(TUBE.aft, TUBE.fore, TUBE.rIn, TUBE.rOut, paint.silver, 56);
  for (const x of [-0.42, -0.12, 0.22, 0.52]) {
    hoop(new Vector3(x, 0, 0), X, TUBE.rOut + 0.002, 0.008, paint.gold, 56);
  }
  for (let x = TUBE.aft + 0.1; x < TUBE.fore - 0.12; x += 0.14) {
    tube(x, x + 0.01, TUBE.rIn - 0.016, TUBE.rIn + 0.001, paint.baffle, 36);
  }
  // Fine-guidance housings on the flanks.
  for (const s of [-1, 1]) {
    box(-0.02, 0, s * (TUBE.rOut + 0.035), 0.16, 0.07, 0.05, paint.pale);
    barrel(-0.08, 0.04, 0.018, 0.018, paint.glass, 16, 0, s * (TUBE.rOut + 0.06));
  }
  // Attitude thrusters near the aft collar.
  for (const a of [0.7, 2.4, 3.9, 5.5]) {
    const y = Math.cos(a) * (TUBE.rOut + 0.02), z = Math.sin(a) * (TUBE.rOut + 0.02);
    barrel(TUBE.aft + 0.04, TUBE.aft + 0.1, 0.016, 0.012, paint.gun, 10, y, z);
  }
  strut(new Vector3(TUBE.fore - 0.02, TUBE.rOut, 0), new Vector3(SHADE.aft + 0.02, SHADE.rOut - 0.01, 0), 0.008, paint.gold, 6);
  disk(MIRROR.secondaryX, MIRROR.secondaryR, 0.014, paint.mirror, 24);
  hoop(new Vector3(MIRROR.secondaryX, 0, 0), X, MIRROR.secondaryR + 0.006, 0.005, paint.gold, 24);
  for (const a of [90, 210, 330].map(d => d * Math.PI / 180)) {
    const y = Math.cos(a), z = Math.sin(a);
    strut(
      new Vector3(MIRROR.secondaryX, y * MIRROR.secondaryR, z * MIRROR.secondaryR),
      new Vector3(MIRROR.secondaryX - 0.02, y * (TUBE.rIn - 0.01), z * (TUBE.rIn - 0.01)),
      0.005, paint.pale, 6
    );
  }
  return mesh();
}

// 03 组合主镜：六边形镜片拼成的圆盘与中央孔
export function mirror() {
  const { disk, hex, tube, mesh } = workshop();
  disk(MIRROR.x, MIRROR.r + 0.012, MIRROR.thick + 0.01, paint.mirrorBack, 48);
  const hexR = MIRROR.hex;
  const stepX = hexR * 1.74, stepY = hexR * 1.52;
  for (let q = -4; q <= 4; q++) {
    for (let r = -4; r <= 4; r++) {
      const y = q * stepY + (r & 1) * stepY * 0.5;
      const z = r * stepX * 0.86;
      if (Math.hypot(y, z) > MIRROR.r - hexR * 0.35) continue;
      if (Math.hypot(y, z) < hexR * 0.7) continue;
      hex(MIRROR.x + 0.014, y, z, hexR * 0.88, 0.014, paint.mirror);
    }
  }
  tube(MIRROR.x - 0.01, MIRROR.x + 0.03, 0.028, 0.046, paint.dark, 24);
  return mesh();
}

// 04 仪器舱：尾部服务舱、相机机柜、反作用轮、散热百叶与对接环
export function bay() {
  const { tube, barrel, box, hoop, ball, mesh } = workshop();
  tube(BAY.aft, BAY.fore, 0.08, BAY.r, paint.pale, 40);
  barrel(BAY.aft - 0.02, BAY.aft + 0.04, BAY.r * 0.92, BAY.r * 0.7, paint.gun, 32);
  hoop(new Vector3(BAY.aft + 0.01, 0, 0), X, 0.07, 0.012, paint.gold, 28);
  // Instrument racks visible after a cut.
  for (const [y, z] of [[0.07, 0.05], [0.07, -0.05], [-0.07, 0.05], [-0.07, -0.05]]) {
    box(-0.82, y, z, 0.22, 0.06, 0.05, paint.dark);
    box(-0.82, y, z, 0.18, 0.012, 0.04, paint.glow);
  }
  for (const a of [0.4, 2.0, 3.6, 5.2]) {
    ball(new Vector3(-0.7, Math.cos(a) * 0.11, Math.sin(a) * 0.11), 0.028, paint.gun, 12);
  }
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2;
    box(-0.96, Math.cos(a) * (BAY.r + 0.01), Math.sin(a) * (BAY.r + 0.01), 0.08, 0.01, 0.04, paint.silver);
  }
  hoop(new Vector3(BAY.fore - 0.01, 0, 0), X, BAY.r + 0.004, 0.008, paint.gold, 40);
  return mesh();
}

// 05 太阳能帆板：上下两翼矩形电池阵、金色汇流条与展开铰链
export function panels() {
  const { box, strut, mesh } = workshop();
  const { x, chord, thick, inner, outer } = PANEL;
  for (const s of [-1, 1]) {
    const y0 = s * inner, y1 = s * outer;
    const cy = (y0 + y1) / 2;
    box(x, cy, 0, chord, Math.abs(y1 - y0), thick, paint.silver);
    const rows = 6, cols = 4;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const py = y0 + s * ((r + 0.5) / rows) * Math.abs(y1 - y0);
        const px = x - chord / 2 + (c + 0.5) / cols * chord;
        box(px, py, thick * 0.7, chord / cols * 0.86, Math.abs(y1 - y0) / rows * 0.82, 0.006, paint.cell);
        box(px, py, -thick * 0.7, chord / cols * 0.86, Math.abs(y1 - y0) / rows * 0.82, 0.006, paint.cell);
      }
    }
    for (let c = 0; c <= cols; c++) {
      const px = x - chord / 2 + c / cols * chord;
      box(px, cy, thick * 0.85, 0.006, Math.abs(y1 - y0) * 0.96, 0.004, paint.bus);
      box(px, cy, -thick * 0.85, 0.006, Math.abs(y1 - y0) * 0.96, 0.004, paint.bus);
    }
    strut(new Vector3(x, s * TUBE.rOut, 0), new Vector3(x, s * inner, 0), 0.012, paint.gold, 8);
  }
  return mesh();
}

// 06 观测成像屏：支架上的处理终端，屏幕显示望远镜传回并处理后的静态图像
export function screen() {
  const { box, strut, mesh } = workshop();
  const { cx, cy, cz, w, h, t } = SCREEN;
  box(cx, cy, cz, w + 0.04, h + 0.04, t, paint.gun);
  box(cx, cy, cz + t * 0.52, w, h, 0.006, paint.screen);
  box(cx, cy - h / 2 - 0.07, cz - 0.01, 0.07, 0.05, 0.035, paint.pale);
  strut(new Vector3(cx, cy - h / 2 - 0.1, cz - 0.01), new Vector3(cx, cy - h / 2 - 0.28, cz - 0.01), 0.012, paint.gold, 8);
  box(cx, cy - h / 2 - 0.3, cz - 0.01, 0.16, 0.03, 0.12, paint.silver);
  return mesh();
}
