import {Vector3} from 'three';
import {catalog,radiusAt} from './model.mjs';

const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
const $ = id => document.getElementById(id);

function makeMarker(label, id, exterior, select, highlight) {
  const line = document.createElementNS('http://www.w3.org/2000/svg','g');
  line.innerHTML = '<path/><circle class="halo" r="7"/><circle class="dot" r="2.6"/>';
  const [path, circle, point] = line.children;
  const button = document.createElement('button');
  button.className = 'pin' + (exterior ? ' exterior' : '');
  button.innerHTML = `<span>${label}</span>` + (exterior ?
    '<span class="more"><svg class="icon"><use href="#i-plus"/></svg></span>' : '');
  button.setAttribute('aria-label',`查看${exterior ? label : catalog[id].title}`);
  button.addEventListener('click',() => select(id));
  button.addEventListener('pointerenter',() => highlight(id));
  button.addEventListener('pointerleave',() => highlight(-1));
  $('markers').append(button);
  $('tethers').append(line);
  if (!exterior) {
    circle.setAttribute('r',0);
    point.setAttribute('r',1.8);
  }
  function hide(value) {
    button.hidden = value;
    line.style.display = value ? 'none' : '';
  }
  function place(x,y,anchorX,anchorY,d) {
    button.style.left = `${Math.round(x)}px`;
    button.style.top = `${Math.round(y)}px`;
    path.setAttribute('d',d);
    for (const dot of [circle,point]) {
      dot.setAttribute('cx',anchorX);
      dot.setAttribute('cy',anchorY);
    }
  }
  hide(true);
  return {button,id,place,hide};
}

export function markers(select,highlight,getState) {
  const exterior = [
    makeMarker('全反射镜面',0,true,select,highlight),
    makeMarker('尾部尖端',5,true,select,highlight)
  ];
  const parts = catalog.map((item,id) => makeMarker(item.digit,id,false,select,highlight));
  const axes = ['x','y','z'].map((name,i) => ({
    v:new Vector3(i === 0 ? 1:0,i === 1 ? 1:0,i === 2 ? 1:0),
    glyph:$('axis-'+name),
    button:document.querySelector(`[data-axis="${name}"]`)
  }));
  function gizmo(q) {
    for (const {v,glyph,button} of axes) {
      const a = v.clone().applyQuaternion(q);
      const dx = a.x*29, dy = -a.y*29;
      const [path,dot] = glyph.children;
      path.setAttribute('d',`M48 48l${dx} ${dy}M48 48l${-dx*.56} ${-dy*.56}`);
      dot.setAttribute('cx',48+dx);
      dot.setAttribute('cy',48+dy);
      glyph.style.opacity = .71+a.z*.27;
      button.style.left = `${48+dx*1.42}px`;
      button.style.top = `${48+dy*1.42}px`;
    }
  }

  return function draw({q,unit,cx,cy,width,height,tall,area,parts:groups,transitioning,spread,slice}) {
    const {mode,labels,solo,selected,hover,power,dragging} = getState();
    if (!tall) gizmo(q);
    const whole = mode === 'whole';
    const visible = labels && !solo && !dragging && !transitioning &&
      (whole || (mode === 'apart' ? spread > .18 : slice > .1));
    $('hud').classList.toggle('quiet', !visible);
    $('hud').inert = !visible;
    if (!visible) return;
    const axis = new Vector3(1,0,0).applyQuaternion(q);
    const len = Math.max(.01,Math.hypot(axis.x,axis.y));
    const nx = -axis.y/len, ny = -axis.x/len;
    const look = new Vector3(0,0,1).applyQuaternion(q.clone().invert());
    const facing = Math.atan2(look.y,look.z);
    const project = p => {
      p.applyQuaternion(q);
      return [cx+unit*p.x,cy-unit*p.y];
    };
    const offscreen = (x,y) => x < 8 || y < 8 || x>width-8 || y>height-8;
    for (const marker of whole ? parts : exterior) marker.hide(true);
    if (whole) {
      exterior[0].button.firstChild.textContent = power ? '全反射镜面' : '普通金属表面';
      exterior.forEach(({button,id,hide,place},i) => {
        const s = i === 0 ? 1:-1;
        const x = i === 0 ? -.975:1.35;
        const r = radiusAt(x), theta = facing+s*(i === 0 ? .46:.15);
        const [px,py] = project(new Vector3(x,r*Math.sin(theta),r*Math.cos(theta)));
        if (offscreen(px,py) || (len < .43 && i === 1)) { hide(true); return; }
        hide(false);
        button.classList.toggle('active',hover===id);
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
    parts.forEach(({button,id,hide,place}) => {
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
  };
}
