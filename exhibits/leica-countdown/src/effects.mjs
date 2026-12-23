import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide,
  LinearFilter, Mesh, MeshBasicMaterial, SRGBColorSpace
} from 'three';
import { filmPoint } from './components.mjs';

const noop = () => {};

// Build a smooth curved quad ribbon floating slightly in front of the film strip
function buildFilmOverlayGeo() {
  const segs = 24;
  const h = 0.23; // inner frame area between sprocket rows
  const pos = [];
  const uv = [];
  const idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = filmPoint(t);
    const pNext = filmPoint(Math.min(1, t + 0.01));
    const pPrev = filmPoint(Math.max(0, t - 0.01));
    const tx = pNext.x - pPrev.x, tz = pNext.z - pPrev.z;
    const len = Math.hypot(tx, tz) || 1;
    // Outward front normal (+z side)
    const nx = -tz / len, nz = tx / len;
    const off = 0.011;
    const x = p.x + nx * off;
    const z = p.z + nz * off;
    pos.push(x, p.y + h * 0.5, z);
    uv.push(t, 1);
    pos.push(x, p.y - h * 0.5, z);
    uv.push(t, 0);
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function formatHMS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(4, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

// Base times (in seconds) for the 5 representative frames from Book 1 Ch. 6
const FRAME_BASE = [
  1200 * 3600,                    // Frame 1: 1200:00:00 (grassland)
  1199 * 3600 + 49 * 60 + 33,     // Frame 2: 1199:49:33 (street)
  1196 * 3600 + 12 * 60 + 4,      // Frame 3: 1196:12:04 (16th frame: dead tree, curved vertical!)
  1187 * 3600 + 27 * 60 + 35,     // Frame 4: 1187:27:35 (indoor)
  1187 * 3600 + 19 * 60 + 6       // Frame 5: 1187:19:06 (lens-cap black frame)
];

function drawFilmCanvas(ctx, w, h, progress, elapsed) {
  ctx.clearRect(0, 0, w, h);
  // Dark film base
  ctx.fillStyle = '#18100d';
  ctx.fillRect(0, 0, w, h);

  const count = 5;
  const pad = 8;
  const fw = (w - pad * (count + 1)) / count;
  const fh = h - 16;

  for (let i = 0; i < count; i++) {
    const fx = pad + i * (fw + pad);
    const fy = 8;
    // Frame reveal ramps sequentially left to right
    const reveal = Math.max(0, Math.min(1, progress * 1.5 - i * 0.14));

    // Monochrome negative scene background
    if (i === 0) {
      // Grassland & mall
      ctx.fillStyle = '#2c2624';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#483e3b';
      ctx.fillRect(fx, fy + fh * 0.55, fw, fh * 0.45);
    } else if (i === 1) {
      // Bright sky / street (high contrast dark digits)
      ctx.fillStyle = '#cfc6be';
      ctx.fillRect(fx, fy, fw, fh * 0.62);
      ctx.fillStyle = '#3b3330';
      ctx.fillRect(fx, fy + fh * 0.62, fw, fh * 0.38);
    } else if (i === 2) {
      // Mottled old wall + dark dead tree trunk
      ctx.fillStyle = '#8b8079';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#5c524d';
      ctx.fillRect(fx + 6, fy + 10, fw * 0.45, fh * 0.35);
      ctx.fillRect(fx + fw * 0.5, fy + fh * 0.45, fw * 0.4, fh * 0.4);
      // Curved dead tree silhouette
      ctx.strokeStyle = '#181210';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(fx + fw * 0.48, fy + fh);
      ctx.quadraticCurveTo(fx + fw * 0.32, fy + fh * 0.5, fx + fw * 0.56, fy + 8);
      ctx.stroke();
    } else if (i === 3) {
      // Indoor room
      ctx.fillStyle = '#241c1a';
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = '#5a4d47';
      ctx.fillRect(fx + 10, fy + 12, fw * 0.35, fh * 0.5);
    } else {
      // Lens-cap pure black frame
      ctx.fillStyle = '#090606';
      ctx.fillRect(fx, fy, fw, fh);
    }

    // Frame border
    ctx.strokeStyle = '#473129';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fx, fy, fw, fh);

    if (reveal > 0.02) {
      const text = formatHMS(FRAME_BASE[i] - elapsed);
      ctx.save();
      ctx.globalAlpha = reveal;
      if (i === 2) {
        // Curved vertical white digits clinging to the dead tree trunk
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = '#ffece6';
        ctx.shadowColor = '#ff5a3c';
        ctx.shadowBlur = 4;
        const chars = text.split('');
        for (let k = 0; k < chars.length; k++) {
          const u = k / (chars.length - 1);
          const cx = fx + fw * (0.48 - Math.sin(u * Math.PI) * 0.14 + u * 0.07);
          const cy = fy + fh - 12 - u * (fh - 24);
          ctx.fillText(chars[k], cx - 3, cy);
        }
      } else {
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (i === 1) {
          // Adaptive dark digits on bright background
          ctx.fillStyle = '#120b09';
          ctx.shadowColor = '#ff6b52';
          ctx.shadowBlur = 2;
        } else {
          // Adaptive white/red-tinted digits on dark background
          ctx.fillStyle = '#fff1ea';
          ctx.shadowColor = '#ff5a3c';
          ctx.shadowBlur = 5;
        }
        ctx.fillText(text, fx + fw * 0.5, fy + fh * 0.48);
      }
      ctx.restore();
    }
  }
}

export function developEffects(probe) {
  const hasDom = typeof document !== 'undefined';
  let canvas = null, ctx = null, tex = null;
  if (hasDom) {
    canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 144;
    ctx = canvas.getContext('2d');
    drawFilmCanvas(ctx, canvas.width, canvas.height, 0, 0);
    tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.minFilter = LinearFilter;
    tex.magFilter = LinearFilter;
  }

  const filmMat = new MeshBasicMaterial({
    map: tex,
    color: hasDom ? 0xffffff : 0xff6b52,
    transparent: true,
    opacity: 0,
    side: DoubleSide,
    depthWrite: false,
    toneMapped: false
  });
  const filmOverlay = new Mesh(buildFilmOverlayGeo(), filmMat);
  filmOverlay.raycast = noop;
  filmOverlay.visible = false;
  probe.parts[3].add(filmOverlay);

  // Dynamic focal-plane shutter curtain indicator blades inside part 03
  const bladeMat = new MeshBasicMaterial({
    color: 0xff6b52,
    transparent: true,
    opacity: 0.7,
    toneMapped: false
  });
  const bladeGeo = new BoxGeometry(0.018, 0.27, 0.036);
  const leftBlade = new Mesh(bladeGeo, bladeMat);
  const rightBlade = new Mesh(bladeGeo, bladeMat);
  leftBlade.raycast = noop;
  rightBlade.raycast = noop;
  leftBlade.visible = false;
  rightBlade.visible = false;
  probe.parts[2].add(leftBlade, rightBlade);

  let lastDraw = -1;

  return function update(v, { solo = -1, time = 0, steady = false } = {}) {
    const dev = v.effect ?? 0;
    const cut = probe.section.value;
    const showFilm = dev > 0.01 && (solo === -1 || solo === 3) && cut > 0.05;
    filmOverlay.visible = showFilm;
    filmMat.opacity = dev * 0.96;

    const elapsed = steady ? 0 : time;
    if (ctx && showFilm) {
      const bucket = steady ? -2 : Math.floor(elapsed * 4) + Math.round(dev * 20) * 1000;
      if (bucket !== lastDraw) {
        lastDraw = bucket;
        drawFilmCanvas(ctx, canvas.width, canvas.height, dev, elapsed);
        tex.needsUpdate = true;
      }
    }

    // Shutter curtain cycle when developing is active
    const showShutter = dev > 0.01 && (solo === -1 || solo === 2);
    leftBlade.visible = showShutter;
    rightBlade.visible = showShutter;
    if (showShutter) {
      const phase = steady ? 0.5 : (0.5 - 0.5 * Math.cos(time * 2.4));
      const gap = 0.02 + phase * 0.13;
      leftBlade.position.set(-0.25 - gap, -0.02, 0.015);
      rightBlade.position.set(-0.25 + gap, -0.02, -0.015);
      bladeMat.opacity = dev * (0.45 + 0.35 * phase);
    }

    return dev > 0.001 && !steady;
  };
}
