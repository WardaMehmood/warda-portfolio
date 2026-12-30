import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type V3 = [number, number, number];
export const W = 3.6;
export const H = 2.4;
const FLAP = 1.52;
const C = {
  tomato: '#d2351a', sun: '#ffb52e', green: '#1c8c77', deep: '#0d3b36', cream: '#fff0d2', cobalt: '#2b3fd6', ink: '#1c1a22',
  white: '#fffaf0', fold: '#f7d99b', lid: '#ffe0a3', inside: '#d9ab62', wine: '#a8260f',
};

const box = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** A flat shape with rounded corners and a soft edge, d thick, its front at z = 0. */
function slab(points: [number, number, number][], d: number) {
  const at = points.map(([x, y]) => new THREE.Vector2(x, y));
  const s = new THREE.Shape();
  points.forEach(([, , r], i) => {
    const p = at[i];
    const from = at[(i + at.length - 1) % at.length].clone().sub(p).setLength(r).add(p);
    const to = at[(i + 1) % at.length].clone().sub(p).setLength(r).add(p);
    if (i) s.lineTo(from.x, from.y);
    else s.moveTo(from.x, from.y);
    s.quadraticCurveTo(p.x, p.y, to.x, to.y);
  });
  s.closePath();
  const bevel = 0.025;
  return new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, bevel - d);
}

/** Merges painted parts into one mesh, so a whole model is a single draw call. */
function kit() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], flat = false) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)).setPosition(...p));
    if (flat) g.computeVertexNormals();
    const c = new THREE.Color(color);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    parts.push(g);
    return self;
  };
  const self = { add, build: () => mergeGeometries(parts) };
  return self;
}

const L = W / 2;
const T = H / 2;

const envelope = () =>
  kit()
    .add(slab([[-L, T, 0.08], [-L, -T, 0.22], [L, -T, 0.22], [L, T, 0.08]], 0.1), C.inside, [0, 0, -0.1])
    .add(box(0.12, H - 0.3, 0.3), C.cream, [-L + 0.06, 0, 0])
    .add(box(0.12, H - 0.3, 0.3), C.cream, [L - 0.06, 0, 0])
    .add(box(W - 0.3, 0.12, 0.3), C.fold, [0, -T + 0.06, 0])
    .add(slab([[-L, T, 0.08], [-L, -T, 0.22], [L, -T, 0.22], [L, T, 0.08], [0, -0.16, 0.2]], 0.1), C.cream, [0, 0, 0.2])
    .add(slab([[-L + 0.12, -T, 0.1], [L - 0.12, -T, 0.1], [0, 0.16, 0.3]], 0.07), C.fold, [0, 0, 0.25])
    .build();

// Hangs from its hinge at y = 0. The seal is part of it.
const flap = () =>
  kit()
    .add(slab([[-L + 0.02, 0, 0.06], [0, -FLAP, 0.34], [L - 0.02, 0, 0.06]], 0.08), C.lid, [0, 0, 0.35])
    .add(new THREE.CylinderGeometry(0.27, 0.3, 0.12, 28).rotateX(Math.PI / 2), C.tomato, [0, -FLAP + 0.3, 0.4])
    .add(new THREE.TorusGeometry(0.2, 0.028, 8, 28), C.wine, [0, -FLAP + 0.3, 0.46])
    .build();

const smile = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.21, 0);
  s.quadraticCurveTo(0, 0.02, 0.21, 0);
  s.bezierCurveTo(0.2, -0.27, -0.2, -0.27, -0.21, 0);
  return new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelSize: 0.02, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 14 });
};

// Origin of both props is on the ground.
const postbox = () =>
  kit()
    .add(new THREE.CylinderGeometry(0.86, 0.92, 0.3, 28), C.ink, [0, 0.15, 0])
    .add(new THREE.CylinderGeometry(0.74, 0.74, 2.3, 28), C.cobalt, [0, 1.42, 0])
    .add(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 28), C.sun, [0, 2.6, 0])
    .add(new THREE.SphereGeometry(0.84, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1), C.cobalt, [0, 2.68, 0])
    .add(box(0.86, 0.3, 0.2), C.sun, [0, 2.1, 0.68])
    .add(box(0.62, 0.1, 0.1, 0.03), C.ink, [0, 2.1, 0.76])
    .add(box(0.7, 0.84, 0.16), C.cream, [0, 1.25, 0.7])
    .add(box(0.46, 0.07, 0.05, 0.02), C.cobalt, [0, 1.44, 0.79])
    .add(box(0.46, 0.07, 0.05, 0.02), C.cobalt, [0, 1.26, 0.79])
    .add(box(0.28, 0.07, 0.05, 0.02), C.cobalt, [-0.09, 1.08, 0.79])
    .build();

const parcels = () => {
  const k = kit();
  const parcel = (w: number, h: number, d: number, color: string, tape: string, [x, y, z]: V3, turn: number) => {
    const at = (dx: number, dy: number, dz: number): V3 => [x + dx * Math.cos(turn) + dz * Math.sin(turn), y + dy, z - dx * Math.sin(turn) + dz * Math.cos(turn)];
    k.add(box(w, h, d, 0.09), color, at(0, h / 2, 0), [0, turn, 0]);
    k.add(box(0.22, h + 0.04, d + 0.04, 0.03), tape, at(0, h / 2, 0), [0, turn, 0]);
    k.add(box(w * 0.26, h * 0.3, 0.05, 0.02), C.white, at(-w * 0.29, h * 0.32, d / 2 + 0.01), [0, turn, 0]);
  };
  parcel(2, 1.25, 1.4, C.sun, C.cobalt, [0, 0, 0], -0.32);
  parcel(1.25, 0.85, 1.05, C.green, C.cream, [-0.12, 1.25, 0], 0.16);
  parcel(0.72, 0.5, 0.65, C.cream, C.tomato, [0.02, 2.1, 0.02], -0.4);
  parcel(0.85, 0.72, 0.8, C.cobalt, C.sun, [-1.15, 0, 0.95], 0.35);
  return k.build();
};

/** A folded paper plane, pointing along +z. */
const plane = () => {
  const nose = [0, 0, 0.5];
  const tail = [0, 0, -0.4];
  const keel = [0, -0.17, -0.36];
  const tri = [nose, [-0.42, 0.09, -0.42], tail, nose, tail, [0.42, 0.09, -0.42], nose, tail, keel];
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3));
  g.computeVertexNormals();
  return g;
};

export function buildModels() {
  return {
    envelope: envelope(),
    flap: flap(),
    smile: smile(),
    eye: new THREE.SphereGeometry(0.135, 20, 14).scale(1, 1.15, 0.4),
    glint: new THREE.SphereGeometry(0.045, 10, 8).scale(1, 1, 0.5),
    postbox: postbox(),
    parcels: parcels(),
    plane: plane(),
    painted: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }),
    ink: new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.35 }),
    white: new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.8 }),
    // Leaves a hole in the picture, so the page behind the canvas shows through.
    hole: new THREE.MeshBasicMaterial({ colorWrite: false }),
    folded: new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, flatShading: true }),
    planeColors: [C.cream, C.sun, C.cobalt, C.cream, C.green, C.sun, C.cream].map((c) => new THREE.Color(c)),
  };
}
