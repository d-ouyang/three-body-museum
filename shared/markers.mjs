import { Vector3 } from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const $ = id => document.getElementById(id);

function makeMarker(label, id, exterior, select, highlight, title = label) {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  line.innerHTML = '<path/><circle class="halo" r="7"/><circle class="dot" r="2.6"/>';
  const [path, circle, point] = line.children;
  const button = document.createElement('button');
  button.className = 'pin' + (exterior ? ' exterior' : '');
  button.innerHTML = `<span>${label}</span>` + (exterior ?
    '<span class="more"><svg class="icon"><use href="#i-plus"/></svg></span>' : '');
  button.setAttribute('aria-label', `查看${exterior ? label : title}`);
  button.addEventListener('click', () => select(id));
  button.addEventListener('pointerenter', () => highlight(id));
  button.addEventListener('pointerleave', () => highlight(-1));
  $('markers').append(button);
  $('tethers').append(line);
  if (!exterior) {
    circle.setAttribute('r', 0);
    point.setAttribute('r', 1.8);
  }
  function hide(value) {
    button.hidden = value;
    line.style.display = value ? 'none' : '';
  }
  function place(x, y, anchorX, anchorY, d) {
    button.style.left = `${Math.round(x)}px`;
    button.style.top = `${Math.round(y)}px`;
    path.setAttribute('d', d);
    for (const dot of [circle, point]) {
      dot.setAttribute('cx', anchorX);
      dot.setAttribute('cy', anchorY);
    }
  }
  hide(true);
  return { button, id, place, hide };
}

// Leader-line labels. Exterior labels (whole view) and per-part anchors come
// from the exhibit adapter: anchors.exterior and anchors.part(id, groups).
export function markers({ catalog, anchors }, select, highlight, getState) {
  const outside = anchors.exterior ?? [];
  const exterior = outside.map(({ label, id }) => makeMarker(label, id, true, select, highlight));
  const parts = catalog.map((item, id) => makeMarker(item.digit, id, false, select, highlight, item.title));
  const axes = ['x', 'y', 'z'].map((name, i) => ({
    v: new Vector3(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0),
    glyph: $('axis-' + name),
    button: document.querySelector(`[data-axis="${name}"]`)
  }));

  function gizmo(q) {
    for (const { v, glyph, button } of axes) {
      const a = v.clone().applyQuaternion(q);
      const dx = a.x * 29, dy = -a.y * 29;
      const [path, dot] = glyph.children;
      path.setAttribute('d', `M48 48l${dx} ${dy}M48 48l${-dx * 0.56} ${-dy * 0.56}`);
      dot.setAttribute('cx', 48 + dx);
      dot.setAttribute('cy', 48 + dy);
      glyph.style.opacity = 0.71 + a.z * 0.27;
      button.style.left = `${48 + dx * 1.42}px`;
      button.style.top = `${48 + dy * 1.42}px`;
    }
  }

  return function draw({ q, unit, cx, cy, width, height, tall, area, pivot, parts: groups, transitioning, spread, slice }) {
    const { mode, labels, solo, selected, hover, effect, dragging } = getState();
    if (!tall) gizmo(q);
    const whole = mode === 'whole';
    const visible = labels && !solo && !dragging && !transitioning &&
      (whole || (mode === 'apart' ? spread > 0.18 : slice > 0.1));
    $('hud').classList.toggle('quiet', !visible);
    $('hud').inert = !visible;
    if (!visible) return;

    const project = p => {
      p.sub(pivot).applyQuaternion(q);
      return [cx + unit * p.x, cy - unit * p.y];
    };
    const offscreen = (x, y) => x < 8 || y < 8 || x > width - 8 || y > height - 8;
    for (const marker of whole ? parts : exterior) marker.hide(true);

    if (whole) {
      exterior.forEach(({ button, id, hide, place }, i) => {
        const spec = outside[i];
        button.firstChild.textContent = effect && spec.labelOn ? spec.labelOn : spec.label;
        const [px, py] = project(spec.point.clone());
        if (offscreen(px, py)) { hide(true); return; }
        hide(false);
        button.classList.toggle('active', hover === id);
        const w = button.offsetWidth, h = button.offsetHeight;
        const rightwards = spec.side === 'right';
        const reach = tall ? 22 : clamp(width * 0.045, 32, 80);
        const leftEdge = tall ? 14 : area.left - 14;
        const rightEdge = tall ? width - 14 : area.right + 5;
        const end = clamp(rightwards ? px + reach : px - reach - w, leftEdge, rightEdge - w);
        let base = clamp(py + (rightwards ? reach * 0.8 : -reach * 0.6), area.top + h - 14, area.bottom + 3);
        if (tall && px >= end - 8 && px <= end + w + 8 && Math.abs(base - py) < h + 8) {
          const above = py - reach - 8, below = py + h + reach + 8;
          base = above >= area.top + h - 14 ? above : clamp(below, area.top + h - 14, area.bottom + 3);
        }
        const start = rightwards ? end : end + w;
        const last = rightwards ? end + w : end;
        place(end, base - h - 2, px, py, `M${px} ${py}L${start} ${base}H${last}`);
      });
      return;
    }

    const [ox, oy] = project((anchors.center ?? new Vector3()).clone());
    const taken = [];
    const partCtx = { mode, slice, spread, effect };
    parts.forEach(({ button, id, hide, place }) => {
      const raw = anchors.part(id, groups, partCtx);
      if (!raw) { hide(true); return; }
      const anchor = raw.clone().add(groups[id].position);
      const [px, py] = project(anchor);
        if (offscreen(px, py)) { hide(true); return; }
      hide(false);
      const r = button.offsetWidth / 2;
      let dx = px - ox, dy = py - oy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const reach = tall ? 30 : 46;
      dx = dx / len * reach; dy = dy / len * reach;
      const ex = clamp(px + dx, area.left + r, area.right - r);
      const ey = clamp(py + dy, area.top + r, area.bottom - r);
      const active = id === selected || id === hover;
      if (!active && taken.some(p => Math.hypot(ex - p.x, ey - p.y) < 35)) { hide(true); return; }
      taken.push({ x: ex, y: ey });
      button.classList.toggle('active', active);
      place(ex - r, ey - r, px, py, `M${px} ${py}L${ex} ${ey}`);
    });
  };
}
