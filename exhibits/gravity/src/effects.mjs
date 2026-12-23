import {
  AdditiveBlending, BufferGeometry, Color, Group, Line, LineDashedMaterial,
  Mesh, MeshBasicMaterial, TorusGeometry, Vector3
} from 'three';

// Exploded axial reference line, and gravitational-wave rings emitted along the
// hull while the broadcast is on. Both hang off the root so they follow the pose.
export function gravitationalEffects({ root }) {
  const line = new Line(
    new BufferGeometry().setFromPoints([new Vector3(-2.85, 0, 0), new Vector3(2.85, 0, 0)]),
    new LineDashedMaterial({ color: 0x92c5df, dashSize: 0.045, gapSize: 0.053, transparent: true, depthWrite: false })
  );
  line.computeLineDistances();
  root.add(line);

  const waves = new Group();
  const ringGeo = new TorusGeometry(1, 0.008, 8, 96).rotateY(Math.PI / 2);
  const c1 = new Color(0x38c2ff), c2 = new Color(0xffd27a);
  for (let i = 0; i < 6; i++) {
    waves.add(new Mesh(ringGeo, new MeshBasicMaterial({
      color: c1.clone(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending
    })));
  }
  root.add(waves);

  return (v, { solo, time }) => {
    line.visible = v.spread > 0.14 && v.isolation < 0.45;
    line.material.opacity = v.spread * 0.48;
    waves.visible = v.effect > 0.01 && (solo < 0 || solo === 0 || solo === 2);
    if (!waves.visible) return;
    waves.children.forEach((ring, i) => {
      const phase = (time * 0.45 + i / 6) % 1;
      ring.position.x = -1.2 + (i % 3) * 1.2;
      ring.scale.setScalar(0.52 + phase * 1.65);
      ring.material.color.copy(c1).lerp(c2, phase * 0.35);
      ring.material.opacity = Math.sin(Math.PI * phase) * 0.55 * v.effect;
    });
  };
}
