import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Everything static is merged into a few vertex-coloured meshes that share one material.
type V3 = [number, number, number];
export const R = 3.2;
export const ROAD = 0.4;
export const STEP = Math.PI / 4;

const C = {
  tomato: '#d2351a', sun: '#ffb52e', green: '#1c8c77', deep: '#0d3b36', cream: '#fff0d2', cobalt: '#2b3fd6', ink: '#1c1a22',
  wood: '#7a3b22', road: '#24393a', mint: '#9ed6c4', grass: '#2aa583', leaf: '#0f6b57', sand: '#f3cf8a', water: '#5cc3dc', white: '#fffaf0',
};

const box = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (a: number, b: number, h: number, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r: number, n = 20) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));

class Kit {
  private parts: THREE.BufferGeometry[] = [];
  constructor(private base = new THREE.Matrix4()) {}
  at(m: THREE.Matrix4) {
    this.base = m;
    return this;
  }
  add(geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: number | V3 = 1, flat = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.clearGroups();
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
        typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
      ).premultiply(this.base),
    );
    if (flat) g.computeVertexNormals();
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(g);
    return this;
  }
  build() {
    const g = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    return g;
  }
}

/** Matrix of a spot on the planet: a runs along the road, b towards the viewer. */
export const spot = (a: number, b: number, lift = 0) =>
  new THREE.Matrix4().makeRotationZ(-a).multiply(new THREE.Matrix4().makeRotationX(b)).multiply(new THREE.Matrix4().makeTranslation(0, R + lift, 0));

const HALF = Math.PI / 2;

const landmarks: Record<string, () => THREE.BufferGeometry> = {
  educatex() {
    const k = new Kit();
    let y = 0;
    ([[C.tomato, 0.27, 0.1], [C.deep, 0.22, -0.14], [C.cream, 0.27, 0.09], [C.cobalt, 0.21, -0.07]] as const).forEach(([color, h, yaw], i) => {
      const w = 1.42 - i * 0.1;
      k.add(box(w, h, 0.9, 0.05), color, [0, y + h / 2, 0], [0, yaw, 0]);
      k.add(box(w - 0.12, h * 0.62, 0.9, 0.01), i === 2 ? C.sand : C.white, [0.05, y + h / 2, 0.025], [0, yaw, 0]);
      y += h;
    });
    k.add(cyl(0.27, 0.32, 0.22), C.ink, [0, y + 0.1, 0]);
    k.add(box(0.86, 0.06, 0.86, 0.02), C.ink, [0, y + 0.25, 0], [0.08, 0.7, 0]);
    k.add(ball(0.05), C.sun, [0, y + 0.3, 0]);
    k.add(box(0.03, 0.02, 0.44, 0.01), C.sun, [0.2, y + 0.275, 0.12], [0.08, 1.05, 0]);
    k.add(cyl(0.02, 0.055, 0.3, 10), C.sun, [0.42, y + 0.09, 0.24]);
    return k.build();
  },
  quizior() {
    const k = new Kit();
    k.add(box(1.6, 0.18, 0.9, 0.07), C.cobalt, [0, 0.09, 0]);
    const q = new THREE.CatmullRomCurve3(([[-0.34, 0.98], [-0.27, 1.26], [0, 1.4], [0.28, 1.27], [0.33, 1], [0.15, 0.8], [0.01, 0.66], [0, 0.5]] as const).map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const o: V3 = [-0.32, 0.2, 0];
    k.add(new THREE.TubeGeometry(q, 40, 0.135, 14), C.sun, o);
    k.add(ball(0.135), C.sun, [-0.34 + o[0], 0.98 + o[1], 0]);
    k.add(ball(0.135), C.sun, [o[0], 0.5 + o[1], 0]);
    k.add(ball(0.16), C.sun, [o[0], 0.17 + o[1], 0]);
    k.add(cyl(0.32, 0.37, 0.2, 28), C.cream, [0.42, 0.27, 0.08]);
    k.add(new THREE.SphereGeometry(0.26, 24, 12, 0, Math.PI * 2, 0, HALF), C.tomato, [0.42, 0.36, 0.08], [0, 0, 0], [1, 0.9, 1]);
    return k.build();
  },
  swiftlines() {
    const k = new Kit();
    k.add(box(1.6, 0.1, 0.8, 0.04), C.cream, [0, 0.05, 0]);
    k.add(box(1.4, 1, 0.06, 0.03), C.mint, [0, 0.62, -0.28]);
    k.add(box(1.7, 0.13, 0.95, 0.06), C.sun, [0, 1.22, 0]);
    k.add(box(1.7, 0.05, 0.96, 0.02), C.tomato, [0, 1.13, 0]);
    for (const x of [-0.7, 0.7]) k.add(box(0.08, 1.1, 0.08, 0.02), C.deep, [x, 0.6, 0.3]);
    k.add(box(0.85, 0.09, 0.28, 0.03), C.tomato, [-0.12, 0.42, -0.05]);
    for (const x of [-0.45, 0.2]) k.add(box(0.06, 0.32, 0.2, 0.02), C.deep, [x, 0.24, -0.05]);
    k.add(box(0.36, 0.5, 0.05, 0.03), C.cobalt, [0.42, 0.78, -0.23]);
    k.add(cyl(0.05, 0.05, 1.5, 12), C.deep, [0.95, 0.75, 0.25]);
    k.add(cyl(0.22, 0.22, 0.07, 28), C.cobalt, [0.95, 1.55, 0.25], [HALF, 0, 0]);
    k.add(box(0.2, 0.13, 0.05, 0.03), C.cream, [0.95, 1.56, 0.28]);
    return k.build();
  },
  excursion() {
    const k = new Kit();
    k.add(cyl(0.88, 0.98, 0.1, 30), C.sand, [0, 0.03, 0]);
    // tent
    k.add(new THREE.ConeGeometry(0.66, 0.86, 4), C.tomato, [0.32, 0.5, 0], [0, HALF / 2 + 0.25, 0], 1, true);
    k.add(new THREE.ConeGeometry(0.34, 0.58, 3), C.deep, [0.43, 0.36, 0.25], [-0.12, 0.25, 0], [0.75, 1, 0.5], true);
    k.add(cyl(0.02, 0.02, 0.34, 8), C.wood, [0.32, 1.04, 0]);
    k.add(box(0.24, 0.14, 0.02, 0.01), C.sun, [0.45, 1.14, 0]);
    // palm
    for (let i = 0; i < 7; i++) k.add(cyl(0.075 - i * 0.004, 0.1 - i * 0.004, 0.24, 9), i % 2 ? '#8d4a2c' : C.wood, [-0.5 - Math.sin(i * 0.28) * 0.14, 0.18 + i * 0.205, -0.05], [0, 0, 0.12 - i * 0.03], 1, true);
    const top: V3 = [-0.62, 1.58, -0.05];
    for (let i = 0; i < 7; i++) {
      const y = (i / 7) * Math.PI * 2 + 0.3;
      const m = new THREE.Matrix4().makeTranslation(...top).multiply(new THREE.Matrix4().makeRotationY(y));
      k.at(m);
      k.add(new THREE.OctahedronGeometry(0.3, 0), i % 2 ? C.grass : C.leaf, [0.26, 0.04, 0], [0, 0, -0.12], [1, 0.16, 0.42], true);
      k.add(new THREE.OctahedronGeometry(0.28, 0), i % 2 ? C.grass : C.leaf, [0.62, -0.1, 0], [0, 0, -0.75], [1, 0.15, 0.36], true);
    }
    k.at(new THREE.Matrix4());
    for (const [x, z] of [[0.07, 0.1], [-0.07, 0.1]]) k.add(ball(0.075, 10), C.wood, [top[0] + x, top[1] - 0.08, top[2] + z]);
    return k.build();
  },
  gamevault() {
    const k = new Kit();
    k.add(box(1.1, 0.16, 0.7, 0.06), C.ink, [0, 0.08, -0.02]);
    k.add(box(0.34, 0.45, 0.2, 0.05), C.ink, [0, 0.34, -0.16]);
    k.at(new THREE.Matrix4().makeTranslation(0, 0.98, 0).multiply(new THREE.Matrix4().makeRotationX(-0.16)));
    k.add(box(1.46, 0.68, 0.34, 0.17), C.cobalt);
    for (const s of [-1, 1]) {
      k.add(new THREE.CapsuleGeometry(0.2, 0.36, 6, 16), C.cobalt, [s * 0.57, -0.32, 0.02], [0.1, 0, s * 0.3]);
      k.add(box(0.36, 0.1, 0.2, 0.05), C.ink, [s * 0.46, 0.35, -0.02]);
      k.add(cyl(0.135, 0.15, 0.1), C.ink, [s * 0.24, -0.13, 0.2], [HALF, 0, 0]);
      k.add(cyl(0.1, 0.1, 0.06), C.cream, [s * 0.24, -0.13, 0.27], [HALF, 0, 0]);
    }
    k.add(box(0.3, 0.1, 0.07, 0.03), C.cream, [-0.48, 0.12, 0.18]).add(box(0.1, 0.3, 0.07, 0.03), C.cream, [-0.48, 0.12, 0.18]);
    ([[0, 0.11, C.sun], [0.11, 0, C.tomato], [-0.11, 0, C.mint], [0, -0.11, C.cream]] as const).forEach(([x, y, c]) => k.add(ball(0.065, 14), c, [0.48 + x, 0.12 + y, 0.18]));
    k.add(box(0.24, 0.07, 0.06, 0.03), C.sun, [0, 0.14, 0.17]);
    return k.build();
  },
  cubot() {
    const k = new Kit();
    k.add(cyl(0.5, 0.58, 0.12, 28), C.deep, [0, 0.05, 0]);
    k.add(new THREE.ConeGeometry(0.26, 0.62, 4), C.cream, [-0.3, 0.4, 0], [Math.PI, 0.5, 0.35], 1, true);
    k.add(box(1.42, 0.98, 0.58, 0.22), C.cream, [0, 0.98, 0]);
    k.add(box(1.12, 0.68, 0.12, 0.05), C.deep, [0, 0.98, 0.26]);
    for (const s of [-1, 1]) {
      k.add(new THREE.TorusGeometry(0.11, 0.04, 10, 20, Math.PI), C.sun, [s * 0.26, 1, 0.33]);
      k.add(ball(0.04, 10), C.sun, [s * 0.26 - 0.11, 1, 0.33]).add(ball(0.04, 10), C.sun, [s * 0.26 + 0.11, 1, 0.33]);
      k.add(cyl(0.17, 0.17, 0.14), C.tomato, [s * 0.74, 0.98, 0], [0, 0, HALF]);
    }
    k.add(new THREE.TorusGeometry(0.09, 0.028, 8, 16, Math.PI), C.sun, [0, 0.86, 0.33], [0, 0, Math.PI]);
    k.add(cyl(0.03, 0.03, 0.26, 10), C.deep, [0, 1.58, 0]).add(ball(0.1, 16), C.tomato, [0, 1.74, 0]);
    return k.build();
  },
  wardrobe() {
    const k = new Kit();
    k.add(box(1.72, 0.1, 0.72, 0.05), C.cream, [0, 0.05, 0]);
    for (const s of [-1, 1]) k.add(cyl(0.045, 0.045, 1.5, 12), C.ink, [s * 0.76, 0.8, 0]).add(ball(0.08, 12), C.sun, [s * 0.76, 1.58, 0]);
    k.add(cyl(0.04, 0.04, 1.6, 12), C.ink, [0, 1.5, 0], [0, 0, HALF]);
    const cut = (pts: number[][]) => {
      const s = new THREE.Shape();
      pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
      [...pts].reverse().forEach(([x, y]) => s.lineTo(-x, y));
      return new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2 }).translate(0, 0, -0.05);
    };
    const shirt = cut([[0.06, 0], [0.15, -0.03], [0.31, -0.2], [0.23, -0.3], [0.17, -0.24], [0.18, -0.66]]);
    const dress = cut([[0.05, 0], [0.11, 0], [0.15, -0.16], [0.09, -0.36], [0.28, -1]]);
    const coat = cut([[0.05, 0], [0.16, -0.04], [0.28, -0.3], [0.27, -0.56], [0.18, -0.55], [0.21, -0.9]]);
    ([[dress, C.tomato, -0.45, 0.35], [shirt, C.sun, 0, 0.3], [coat, C.cobalt, 0.43, 0.35]] as const).forEach(([g, c, x, yaw]) => {
      k.add(g, c, [x, 1.32, 0], [0, yaw, 0]);
      k.add(new THREE.TorusGeometry(0.05, 0.014, 8, 14, Math.PI * 1.5), C.ink, [x, 1.47, 0], [0, yaw, -HALF]);
      k.add(cyl(0.014, 0.014, 0.1, 6), C.ink, [x, 1.38, 0]);
    });
    k.add(box(0.22, 0.05, 0.03, 0.01), C.ink, [0.44, 0.92, 0.06], [0, 0.35, 0], [1.9, 1, 1.4]);
    return k.build();
  },
  feedback() {
    const k = new Kit();
    k.add(cyl(0.47, 0.5, 0.16, 32), C.ink, [-0.25, 0.08, 0]);
    k.add(cyl(0.42, 0.42, 1.1, 32), C.tomato, [-0.25, 0.66, 0]);
    k.add(cyl(0.49, 0.49, 0.12, 32), C.tomato, [-0.25, 1.25, 0]);
    k.add(new THREE.SphereGeometry(0.46, 28, 10, 0, Math.PI * 2, 0, HALF), C.tomato, [-0.25, 1.3, 0], [0, 0, 0], [1, 0.42, 1]);
    k.add(box(0.5, 0.09, 0.1, 0.03), C.ink, [-0.25, 1.06, 0.4]);
    k.add(box(0.36, 0.3, 0.05, 0.02), C.cream, [-0.25, 0.7, 0.41]);
    // the envelope leaning on it
    k.at(new THREE.Matrix4().makeTranslation(0.5, 0.42, 0.26).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.18, -0.18, -0.16))));
    k.add(box(0.94, 0.64, 0.09, 0.04), C.white);
    for (const s of [-1, 1]) k.add(box(0.56, 0.035, 0.02, 0.008), C.deep, [s * 0.21, 0.12, 0.055], [0, 0, s * 0.62]);
    k.add(cyl(0.09, 0.09, 0.04, 20), C.sun, [0, -0.03, 0.06], [HALF, 0, 0]);
    return k.build();
  },
};

function world() {
  const k = new Kit();
  k.add(new THREE.SphereGeometry(R, 72, 48), C.green);
  const band = (b: number, w: number, color: string, lift: number) => {
    const pts = Array.from({ length: 7 }, (_, i) => {
      const t = b - w / 2 + (w * i) / 6;
      return new THREE.Vector2(Math.cos(t) * (R + lift), Math.sin(t) * (R + lift));
    });
    k.add(new THREE.LatheGeometry(pts, 120), color, [0, 0, 0], [HALF, 0, 0]);
  };
  band(ROAD, 0.25, C.cream, 0.012);
  band(ROAD, 0.21, C.road, 0.022);
  const dash = box(0.24, 0.012, 0.045, 0.005);
  for (let i = 0; i < 40; i++) k.at(spot((i / 40) * Math.PI * 2, ROAD, 0.024)).add(dash, C.cream);
  k.at(new THREE.Matrix4());

  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fromStop = (a: number) => Math.abs(((((a / STEP) % 1) + 1.5) % 1) - 0.5) * STEP; // angle to the nearest stop
  const trunk = cyl(0.045, 0.065, 0.36, 7);
  const cone = new THREE.ConeGeometry(0.29, 0.56, 7);
  const crown = new THREE.IcosahedronGeometry(0.33, 1);
  const greens = [C.leaf, C.grass, C.sun, '#148068', C.grass];
  const tree = (a: number, b: number, s: number) => {
    const c = greens[Math.floor(rnd() * greens.length)];
    k.at(spot(a, b, -0.03).multiply(new THREE.Matrix4().makeRotationY(rnd() * 6)).multiply(new THREE.Matrix4().makeScale(s, s, s)));
    k.add(trunk, C.wood, [0, 0.18, 0]);
    if (rnd() > 0.45) k.add(cone, c, [0, 0.55, 0], [0, 0, 0], 1, true).add(cone, c, [0, 0.86, 0], [0, 0.4, 0], 0.76, true);
    else k.add(crown, c, [0, 0.62, 0], [0, 0, 0], 1, true);
  };
  // the lake with a small boat, on the side that faces the viewer
  k.at(new THREE.Matrix4());
  const lake = (a: number, b: number, w: number, d: number) => k.at(spot(a, b)).add(ball(1, 32), C.cream, [0, -0.05, 0], [0, 0, 0], [w + 0.07, 0.09, d + 0.07]).add(ball(1, 32), C.water, [0, -0.05, 0], [0, 0, 0], [w, 0.115, d]);
  lake(0, 1.42, 0.95, 0.8);
  k.at(spot(0, 1.42, 0.06)).add(box(0.42, 0.13, 0.2, 0.06), C.tomato, [0.1, 0.05, 0.1], [0, 0.5, 0]).add(new THREE.ConeGeometry(0.17, 0.42, 3), C.cream, [0.1, 0.32, 0.1], [0, 0.5, 0], [1, 1, 0.35], true);
  const taken: [number, number][] = [];
  const free = (a: number, b: number, gap: number) => {
    const p = new THREE.Vector3().setFromMatrixPosition(spot(a, b));
    for (const [x, y] of taken) if (p.distanceTo(new THREE.Vector3().setFromMatrixPosition(spot(x, y))) < gap) return false;
    taken.push([a, b]);
    return true;
  };
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2;
    const front = rnd() < 0.5;
    const b = front ? 0.66 + rnd() * 0.5 : -1 + rnd() * 1.12;
    const near = fromStop(a);
    if (front ? b < 1.02 && near < 0.4 : b > -0.5 && near < 0.3) continue;
    if (!free(a, b, front ? 0.55 : 0.5)) continue;
    if (rnd() < 0.16) k.at(spot(a, b)).add(new THREE.IcosahedronGeometry(0.17, 0), C.mint, [0, 0.04, 0], [rnd(), rnd() * 6, 0], [1.2, 0.8, 1], true);
    else tree(a, b, 0.62 + rnd() * 0.4);
  }
  return k.build();
}

function bus() {
  const k = new Kit();
  k.add(box(1.25, 0.56, 0.52, 0.13), C.sun, [0, 0.45, 0]);
  k.add(box(1.0, 0.07, 0.4, 0.03), C.cream, [-0.04, 0.745, 0]);
  k.add(box(1.262, 0.08, 0.53, 0.03), C.tomato, [0, 0.33, 0]);
  for (let i = 0; i < 4; i++) k.add(box(0.21, 0.2, 0.54, 0.04), C.deep, [-0.45 + i * 0.255, 0.55, 0]);
  k.add(box(0.05, 0.24, 0.4, 0.02), C.deep, [0.61, 0.54, 0]);
  for (const z of [-0.17, 0.17]) k.add(ball(0.05, 12), C.cream, [0.615, 0.3, z]).add(ball(0.035, 10), C.tomato, [-0.62, 0.3, z]);
  k.add(box(0.1, 0.07, 0.54, 0.03), C.ink, [0.59, 0.2, 0]).add(box(0.1, 0.07, 0.54, 0.03), C.ink, [-0.59, 0.2, 0]);
  return k.build();
}

function axle() {
  const k = new Kit();
  for (const z of [-0.23, 0.23]) {
    k.add(cyl(0.135, 0.135, 0.1, 20), C.ink, [0, 0, z], [HALF, 0, 0]);
    k.add(cyl(0.07, 0.07, 0.115, 6), C.cream, [0, 0, z], [HALF, 0, 0], 1, true);
  }
  return k.build();
}

function sign() {
  const k = new Kit();
  for (const x of [-0.6, 0.6]) k.add(box(0.07, 0.42, 0.07, 0.02), C.wood, [x, 0.14, 0]);
  k.add(box(1.86, 0.5, 0.1, 0.05), C.deep, [0, 0.52, 0]);
  return k.build();
}

function cloud() {
  const k = new Kit();
  ([[0, 0, 0.5], [0.55, -0.1, 0.38], [-0.55, -0.12, 0.36], [0.25, 0.25, 0.36], [0.98, -0.2, 0.24], [-0.93, -0.22, 0.22]] as const).forEach(([x, y, r]) => k.add(ball(r, 24), '#fffaf0', [x, y, 0], [0, 0, 0], [1, 1, 0.7]));
  return k.build();
}

function build(names: { id: string; title: string }[]) {
  const canvases = names.map(({ title }) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 116;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const draw = () => {
      const x = c.getContext('2d')!;
      x.fillStyle = C.cream;
      x.fillRect(0, 0, 512, 116);
      x.fillStyle = C.deep;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const cut = title.length > 20 ? title.indexOf(' ') : -1;
      const lines = cut > 0 ? [title.slice(0, cut), title.slice(cut + 1)] : [title];
      let f = lines.length > 1 ? 44 : 58;
      do x.font = `${f--}px "Dela Gothic One", sans-serif`;
      while (Math.max(...lines.map((l) => x.measureText(l).width)) > 470);
      lines.forEach((l, i) => x.fillText(l, 256, 60 + (i - (lines.length - 1) / 2) * 50));
      t.needsUpdate = true;
    };
    draw();
    // The font may arrive before or after this runs.
    document.fonts.load('58px "Dela Gothic One"').then(draw, () => {});
    document.fonts.addEventListener('loadingdone', draw);
    return new THREE.MeshBasicMaterial({ map: t });
  });
  return {
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }),
    world: world(),
    bus: bus(),
    axle: axle(),
    sign: sign(),
    cloud: cloud(),
    face: new THREE.PlaneGeometry(1.74, 0.394),
    hit: new THREE.BoxGeometry(1.9, 2, 1.3).translate(0, 0.9, 0),
    signs: canvases,
    landmarks: names.map(({ id }) => (landmarks[id] ?? landmarks.swiftlines)()),
  };
}

let cache: ReturnType<typeof build> | undefined;
/** Built once and kept, so scrolling away and back costs nothing. */
export const models = (names: { id: string; title: string }[]) => (cache ??= build(names));
