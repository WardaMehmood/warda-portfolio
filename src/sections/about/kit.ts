import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const INK = '#1c1a22';

export function roundRect<T extends THREE.Path>(s: T, w: number, h: number, r: number, cx = 0, cy = 0) {
  const l = cx - w / 2, b = cy - h / 2;
  s.moveTo(l + r, b);
  s.lineTo(l + w - r, b).absarc(l + w - r, b + r, r, -Math.PI / 2, 0);
  s.lineTo(l + w, b + h - r).absarc(l + w - r, b + h - r, r, 0, Math.PI / 2);
  s.lineTo(l + r, b + h).absarc(l + r, b + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(l, b + r).absarc(l + r, b + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/** A thick plate with soft edges, centred on its own depth. */
export function plate(s: THREE.Shape, d: number, bevel: number) {
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 14 });
  g.translate(0, 0, bevel - d / 2);
  const out = toCreasedNormals(g, 0.6);
  // Keep both large faces perfectly flat, or the soft edge smears across them.
  const p = out.attributes.position, n = out.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const z = p.getZ(i);
    if (Math.abs(Math.abs(z) - d / 2) > 1e-4 || Math.abs(p.getZ(i + 1) - z) > 1e-4 || Math.abs(p.getZ(i + 2) - z) > 1e-4) continue;
    for (let k = 0; k < 3; k++) n.setXYZ(i + k, 0, 0, Math.sign(z));
  }
  return out;
}

/** Materials and meshes with one shared reflection, and a single place to free them. */
export function createKit(gl: THREE.WebGLRenderer) {
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  const pm = new THREE.PMREMGenerator(gl);
  const room = new RoomEnvironment();
  const env = keep(pm.fromScene(room, 0.04));
  room.dispose();
  pm.dispose();
  return {
    keep,
    std: (o: THREE.MeshPhysicalMaterialParameters) => keep(new THREE.MeshPhysicalMaterial({ envMap: env.texture, envMapIntensity: 0.16, roughness: 0.5, ...o })),
    add(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) {
      const o = new THREE.Mesh(keep(g), m);
      o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true;
      parent.add(o);
      return o;
    },
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
export type Kit = ReturnType<typeof createKit>;
