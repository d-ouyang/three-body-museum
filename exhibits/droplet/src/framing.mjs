import { Euler, Quaternion, Vector3 } from 'three';
import { catalog, radiusAt } from './model.mjs';

const clamp = (v,a,b) => Math.min(Math.max(v,a),b);
const profile = Array.from({length:101}, (_,i) => {
  const x = 3.5*(i/100)**2-1.75;
  return { x, r:radiusAt(x) };
});

// Frame the projected silhouette, not the midpoint of the 3.5 m axis. The
// rounded pole carries most of the visual mass, especially on a narrow phone.
export function frame({left,right,top,bottom}, mode, tall, solo = -1, orientation) {
  const width = Math.max(right-left,1), height = Math.max(bottom-top,1);
  const apart = mode === 'apart' && solo < 0;
  const cut = mode === 'cut' && solo < 0;
  const vertical = tall && height >= .98*width;
  let tilt = vertical ? clamp(Math.atan2(height,width)+.19,.94,1.24) :
    clamp(Math.atan2(height,width)*.70,.23,.52);
  let yaw = .38;
  if (cut) { tilt = vertical ? tilt : tilt*.7; yaw = .29; }
  if (apart) { tilt = vertical ? Math.PI/2-.045 : .134; yaw = .4; }
  if (solo > 0) {
    yaw = [0,1.03,.52,.39,.68,-.59][solo];
    tilt = solo === 5 && vertical ? .91 : .25;
  }
  const q = orientation ?? new Quaternion().setFromEuler(new Euler(0,yaw,tilt,'ZYX'));
  const axis = new Vector3(1,0,0).applyQuaternion(q);
  const up = new Vector3(0,1,0).applyQuaternion(q);
  function extent(k) {
    const a = axis[k], b = up[k];
    const transverse = Math.sqrt(Math.max(0,1-a*a));
    let min = Infinity, max = -Infinity;
    function include(center, radius) {
      min = Math.min(min,center-radius);
      max = Math.max(max,center+radius);
    }
    if (solo > 0) {
      include(0,catalog[solo].size*.53);
    } else {
      for (const {x,r} of profile) {
        include(x*a,r*transverse + (apart ? Math.abs(b)*.918 : 0));
      }
      if (apart) for (const entry of catalog.slice(1)) {
        include((entry.x+entry.travel)*a,entry.size*.53);
      }
    }
    return { mid:(max+min)/2, span:max-min };
  }
  const x = extent('x'), y = extent('y');
  const fit = solo > 0 ? .91 : cut ? .93 : .982;
  const scale = fit * Math.min(width/x.span,height/y.span);
  return {
    q, scale,
    cx:(left+right)/2 - x.mid*scale,
    cy:(top+bottom)/2 + y.mid*scale
  };
}
