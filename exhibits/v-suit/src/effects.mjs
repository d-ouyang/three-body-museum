import { Mesh } from 'three';
import { fanBlades } from './components.mjs';
import { PACK } from './layout.mjs';

const unpickable = () => {};

// "Enter game": the visor, sensor dots, coolant and cables are shaded from
// the shared uniforms; this adds the compressor fan behind the pack grille
// and times the sensor wave from the moment the switch turns on. With
// reduced motion the fan stands still and every dot is lit at once.
export function gameEffects(probe) {
  const packPart = probe.parts[2];
  const { since } = probe.finishes;
  const fan = new Mesh(fanBlades(), probe.finishes.material());
  fan.raycast = unpickable;
  fan.position.set(PACK.fan.x, PACK.fan.y, PACK.fan.z - 0.008);
  packPart.add(fan);

  let onAt = null, last = 0, angle = 0;
  function update(v, { time = 0, steady = false } = {}) {
    const dt = Math.max(0, Math.min(0.1, time - last));
    last = time;
    if (v.effect <= 0.01) onAt = null;
    else if (onAt === null) onAt = time;
    since.value = steady ? 99 : onAt === null ? 0 : time - onAt;
    if (!steady) angle = (angle + dt * v.effect * 14) % (Math.PI * 2);
    fan.rotation.z = angle;
    return !steady && v.effect > 0.01 && since.value < 3;
  }
  update({ effect: 0 });
  return update;
}
