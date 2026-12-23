import { DoubleSide, ShaderMaterial, Vector3 } from 'three';

// Dusk-lit workshop shading. Every part shares one section plane in part
// space: fragments with z > cutZ are discarded and model.pick() applies the
// same test on the CPU. Ball meshes are translated inside their part, so each
// material carries a `lift` (the mesh offset) that brings positions into part
// space. Back faces of solids only show through the cut and are painted as
// hatched section fill; back faces of thin shells are lit as interior walls.
const vertex = /* glsl */`
  attribute vec3 alloy;
  attribute vec3 finish;
  uniform vec3 lift;
  varying vec3 p, n, tint, surface;
  void main() {
    p = position + lift;
    n = normalMatrix * normal;
    tint = alloy;
    surface = finish;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }`;

const fragment = /* glsl */`
  varying vec3 p, n, tint, surface;
  uniform float cutZ, chosen, drive, clock, steady;
  uniform vec3 balls[3];
  const vec3 KEY = vec3(-.62, .5, .6);
  const vec3 SUN = vec3(1., .8, .58);
  float spot(vec3 v, vec3 d, float k) { return pow(max(0., dot(v, normalize(d))), k); }
  vec3 light(vec3 normal) {
    float key = max(0., dot(normal, normalize(KEY)));
    float fill = max(0., dot(normal, normalize(vec3(.75, -.1, .55))));
    float rim = pow(1. - max(0., normal.z), 3.);
    return vec3(.1, .09, .1) + SUN * key * .95 + vec3(.38, .48, .68) * fill * .38 + vec3(1., .62, .36) * rim * .16;
  }
  // A dim canteen hall: dark floor, warm walls and a broken window at dusk.
  vec3 hall(vec3 r) {
    vec3 c = mix(vec3(.2, .15, .12), vec3(.66, .54, .44), smoothstep(-.45, .2, r.y));
    c = mix(c, vec3(.4, .4, .46), smoothstep(.35, .95, r.y));
    c += vec3(1.2, .78, .45) * spot(r, KEY, 22.) * 1.6;
    c += vec3(1., .6, .32) * spot(r, vec3(-.9, .15, .4), 6.) * .35;
    c += vec3(.5, .62, .85) * spot(r, vec3(.8, .3, .5), 10.) * .25;
    return c;
  }
  float blade() {
    if (cutZ > 8.) return 0.;
    return 1. - smoothstep(0., max(fwidth(p.z) * 1.6, .003), cutZ - p.z);
  }
  void main() {
    if (p.z > cutZ + 1e-4) discard;
    vec3 normal = normalize(n) * (gl_FrontFacing ? 1. : -1.);
    float kind = surface.z;
    vec3 c;
    if (!gl_FrontFacing && kind > .5) {
      float hatch = step(.5, fract((p.x - p.y) * 70.));
      c = mix(tint * .5 + vec3(.06, .05, .05), tint * .72 + vec3(.14, .12, .1), hatch * .7);
      if (surface.y > .01) c = mix(c, tint * 1.15, surface.y);
    } else if (!gl_FrontFacing) {
      float lit = max(0., dot(normal, normalize(KEY)));
      c = tint * (.32 + .45 * lit) * vec3(1., .92, .84);
    } else {
      vec3 r = reflect(vec3(0., 0., -1.), normal);
      c = tint * light(normal) * (1. - surface.x * .45);
      c += SUN * surface.x * .55 * spot(r, KEY, 40.);
      if (kind > 2.5) {
        float edge = pow(1. - max(0., normal.z), 2.);
        c = tint * hall(r) * (1. + .25 * edge) + SUN * spot(r, KEY, 160.) * 1.6;
      }
      if (kind > 1.5 && kind < 2.5) {
        c *= .82 + .18 * step(.35, fract(p.y * 220.));
        float near = 0.;
        for (int i = 0; i < 3; i++) {
          vec2 d = p.xz - balls[i].xz;
          near += exp(-dot(d, d) / .03) * exp(-max(0., balls[i].y - .62) * 2.2);
        }
        float hum = steady > .5 ? 1. : .9 + .1 * sin(clock * 9. + p.x * 20.);
        c = mix(c, vec3(.45, .9, 1.) * (.9 + 1.3 * near) * hum, drive * clamp(.22 + near * .9, 0., 1.));
      }
      if (surface.y > .01) c = mix(c, tint * 1.25, surface.y);
    }
    c = mix(c, vec3(1., .82, .55), blade() * .8);
    float f = pow(1. - clamp(normal.z, 0., 1.), 2.6);
    c += vec3(1., .72, .4) * chosen * (.06 + .5 * f);
    gl_FragColor = vec4(c, 1.);
  }`;

export function optics() {
  const cutZ = { value: 9 }, drive = { value: 0 }, clock = { value: 0 }, steady = { value: 0 };
  const balls = { value: [new Vector3(), new Vector3(), new Vector3()] };
  function material(lift = new Vector3()) {
    return new ShaderMaterial({
      uniforms: { cutZ, drive, clock, steady, balls, chosen: { value: 0 }, lift: { value: lift } },
      vertexShader: vertex,
      fragmentShader: fragment,
      side: DoubleSide,
      toneMapped: false
    });
  }
  return { cutZ, drive, clock, steady, balls, material };
}
