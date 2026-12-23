import { Quaternion, Vector3 } from 'three';
import { catalog, radiusAt } from './model.mjs';

const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
const $ = id => document.getElementById(id);
const X = new Vector3(1,0,0), Z = new Vector3(0,0,1);
const inverse = new Quaternion();

// Re-places the shell's leader labels with the droplet's original layout: text
// offset along the axis normal, clear of the silhouette. Runs right after the
// shell has drawn them in the same frame. Markers are the shell's DOM, in order:
// the exterior labels, then one per part; tethers mirror that order.
export function relayLeaders({ q, unit, cx, cy, tall, area, mode, spread, groups, selected, hover }) {
  if ($('hud').classList.contains('quiet')) return;
  const width = $('stage').clientWidth, height = $('stage').clientHeight;
  const lines = $('tethers').children;
  const markers = Array.from($('markers').children, (button, i) => {
    const [path, ...dots] = lines[i].children;
    return {
      button,
      hide(value) {
        button.hidden = value;
        lines[i].style.display = value ? 'none' : '';
      },
      place(x,y,anchorX,anchorY,d) {
        button.style.left = `${Math.round(x)}px`;
        button.style.top = `${Math.round(y)}px`;
        path.setAttribute('d',d);
        for (const dot of dots) {
          dot.setAttribute('cx',anchorX);
          dot.setAttribute('cy',anchorY);
        }
      }
    };
  });
  const exterior = markers.slice(0,2), parts = markers.slice(2);
  const whole = mode === 'whole';
  const axis = X.clone().applyQuaternion(q);
  const len = Math.max(.01,Math.hypot(axis.x,axis.y));
  const nx = -axis.y/len, ny = -axis.x/len;
  const look = Z.clone().applyQuaternion(inverse.copy(q).invert());
  const facing = Math.atan2(look.y,look.z);
  const project = p => {
    p.applyQuaternion(q);
    return [cx+unit*p.x,cy-unit*p.y];
  };
  const offscreen = (x,y) => x < 8 || y < 8 || x>width-8 || y>height-8;
  for (const marker of whole ? parts : exterior) marker.hide(true);
  if (whole) {
    exterior.forEach(({button,hide,place},i) => {
      const s = i === 0 ? 1:-1;
      const x = i === 0 ? -.975:1.35;
      const r = radiusAt(x), theta = facing+s*(i === 0 ? .46:.15);
      const [px,py] = project(new Vector3(x,r*Math.sin(theta),r*Math.cos(theta)));
      if (offscreen(px,py) || (len < .43 && i === 1)) { hide(true); return; }
      hide(false);
      const w = button.offsetWidth, h = button.offsetHeight;
      const support = (i === 0 ? .60:.93)*r*unit + (tall ? 23 : clamp(height*.066,29,72));
      const rightwards = nx*s > 0;
      const leftEdge = tall ? 14 : area.left-14;
      const rightEdge = tall ? width-14 : area.right+5;
      const end = clamp(px+nx*s*support+(rightwards ? 14:-14) - (rightwards ? 0:w),
        leftEdge,rightEdge-w);
      const base = clamp(py+ny*s*support,area.top+h-14,area.bottom+3);
      const start = rightwards ? end : end+w;
      const last = rightwards ? end+w : end;
      place(end,base-h-2,px,py,`M${px} ${py}L${start} ${base}H${last}`);
    });
    return;
  }

  const taken = [];
  parts.forEach(({button,hide,place},id) => {
    const isShell = id === 0;
    const direction = id%2 === 0 ? 1:-1;
    const x = isShell ? -.64 : groups[id].position.x;
    let [px,py] = project(new Vector3(x,0,0));
    const out = mode === 'cut' ? radiusAt(x) : isShell ? .69+spread*.92 : catalog[id].size*.5;
    const start = isShell ? out-.085 : Math.min(out*.55,.19);
    const offset = isShell || mode === 'cut' ? out*unit+26 :
      (id === 5 ? .26 : out)*unit+(tall ? 10 : 20);
    px += direction*nx*start*unit;
    py += direction*ny*start*unit;
    if (offscreen(px,py)) { hide(true); return; }
    hide(false);
    const r = button.offsetWidth/2;
    const ex = clamp(px+direction*nx*(offset-start*unit),area.left+r,area.right-r);
    const ey = clamp(py+direction*ny*(offset-start*unit),area.top-5,area.bottom);
    const active = id === selected || id === hover;
    if (!active && taken.some(p => Math.hypot(ex-p.x,ey-p.y) < 35)) {
      hide(true); return;
    }
    taken.push({x:ex,y:ey});
    button.classList.toggle('active',active);
    place(ex-r,ey-r,px,py,`M${px} ${py}L${ex} ${ey}`);
  });
}
