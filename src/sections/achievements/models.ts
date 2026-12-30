import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Static shapes are merged into a few vertex-coloured meshes, so the whole stage stays at a few draw calls.
type V3 = [number, number, number];
export const C = {
  tomato: '#d2351a', sun: '#ffb52e', green: '#1c8c77', deep: '#0d3b36', cream: '#fff0d2', cobalt: '#2b3fd6', ink: '#1c1a22',
  mint: '#9ed6c4', wood: '#f0c27c', curtain: '#17665a', board: '#13524a', boardAlt: '#115048', white: '#fffaf0',
};

export const DISC = 3.45; // radius of the turntable
export const DISC_TOP = 0.34;
export const STEP_TOP = 1.45; // where the trophy stands
export const SIDE_TOP = 0.98; // where the medal stands are
export const SIDE_X = 1.96;
export const HOOK = 2.12; // height of the bar a medal hangs from

const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const cyl = (a: number, b: number, h: number, n = 40) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r: number, n = 24) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7));
const vec = (p: readonly (readonly number[])[]) => p.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z));

class Kit {
  private parts: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], flat = false) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.clearGroups();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    if (flat) g.computeVertexNormals();
    const c = new THREE.Color(color);
    const a = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.parts.push(g);
    geo.dispose();
    return this;
  }
  /** A round line through points, with round ends. */
  line(points: readonly (readonly number[])[], radius: number, color: string, turn: V3 = [0, 0, 0], tension = 0.5) {
    const pts = vec(points);
    this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', tension), pts.length * 10, radius, 10), color, [0, 0, 0], turn);
    const q = new THREE.Euler(...turn);
    for (const end of [pts[0], pts[pts.length - 1]]) this.add(ball(radius, 12), color, end.clone().applyEuler(q).toArray() as V3);
    return this;
  }
  build() {
    const g = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    return g;
  }
}

/** Turntable, podium and the two frames the medals hang in. */
function turntable() {
  const k = new Kit();
  k.add(cyl(DISC, DISC + 0.06, 0.26, 72), C.cream, [0, 0.13, 0]);
  k.add(cyl(DISC - 0.16, DISC - 0.16, 0.1, 72), C.green, [0, DISC_TOP - 0.05, 0]);
  const block = (x: number, w: number, d: number, top: number, color: string) => {
    k.add(box(w, top - DISC_TOP - 0.1, d, 0.07), color, [x, (top + DISC_TOP - 0.14) / 2, 0]);
    k.add(box(w + 0.12, 0.17, d + 0.12, 0.08), C.cream, [x, top - 0.085, 0]);
  };
  block(-SIDE_X, 1.98, 1.42, SIDE_TOP, C.cobalt);
  block(SIDE_X, 1.98, 1.42, SIDE_TOP, C.sun);
  block(0, 1.95, 1.72, STEP_TOP, C.tomato);
  // Bands on the middle block, so the big face is not empty.
  for (const y of [0.62, 0.86, 1.1]) k.add(box(1.97, 0.07, 1.74, 0.03), '#ec5a3a', [0, y, 0]);
  return k.build();
}

function frame(foot: string) {
  const k = new Kit();
  const w = 0.86;
  const pts = [[-w, 0], [-w, 1], [-w, HOOK - 0.24], [-w + 0.07, HOOK - 0.07], [-w + 0.24, HOOK], [0, HOOK], [w - 0.24, HOOK], [w - 0.07, HOOK - 0.07], [w, HOOK - 0.24], [w, 1], [w, 0]];
  k.line(pts, 0.065, C.white, [0, 0, 0], 0.3);
  for (const x of [-w, w]) k.add(cyl(0.15, 0.19, 0.12, 24), foot, [x, 0.06, 0]);
  return k.build();
}

type Medal = { enamel: string; ribbon: string; stripe: string };
/** Hangs from its origin. The front and the back carry different signs. */
function medal({ enamel, ribbon, stripe }: Medal, front: (k: Kit) => void, back: (k: Kit) => void) {
  const k = new Kit();
  for (const s of [-1, 1]) {
    k.add(box(0.3, 0.92, 0.05, 0.02), ribbon, [s * 0.2, -0.36, s * 0.015], [0, 0, s * -0.46]);
    k.add(box(0.09, 0.9, 0.07, 0.02), stripe, [s * 0.2, -0.36, s * 0.015], [0, 0, s * -0.46]);
  }
  k.add(new THREE.TorusGeometry(0.11, 0.035, 10, 24), C.sun, [0, -0.76, 0]);
  const y = -1.36;
  k.add(cyl(0.62, 0.62, 0.15, 56), C.sun, [0, y, 0], [Math.PI / 2, 0, 0]);
  k.add(new THREE.TorusGeometry(0.6, 0.085, 14, 56), C.sun, [0, y, 0]);
  k.add(cyl(0.51, 0.51, 0.19, 56), enamel, [0, y, 0], [Math.PI / 2, 0, 0]);
  const sign = new Kit();
  front(sign);
  const other = new Kit();
  back(other);
  const f = sign.build().translate(0, y, 0.12);
  const b = other.build().rotateY(Math.PI).translate(0, y, -0.12);
  const body = k.build();
  const all = mergeGeometries([body, f, b]);
  [body, f, b].forEach((g) => g.dispose());
  return all;
}

const question = (k: Kit) => {
  k.line([[-0.17, 0.13], [-0.13, 0.26], [0.02, 0.31], [0.17, 0.22], [0.16, 0.07], [0.03, -0.03], [0, -0.13]], 0.062, C.white);
  k.add(ball(0.075, 16), C.white, [0, -0.29, 0]);
};
const speech = (k: Kit) => {
  k.add(box(0.62, 0.4, 0.09, 0.045), C.white, [0, 0.05, 0]);
  k.add(new THREE.ConeGeometry(0.13, 0.26, 3), C.white, [-0.14, -0.2, 0], [Math.PI, 0, 0.35], [1, 1, 0.34], true);
  [-0.17, 0, 0.17].forEach((x) => k.add(ball(0.05, 12), C.tomato, [x, 0.05, 0.05]));
};
const code = (k: Kit) => {
  k.line([[-0.2, 0.18], [-0.38, 0], [-0.2, -0.18]], 0.052, C.white, [0, 0, 0], 0.05);
  k.line([[0.2, 0.18], [0.38, 0], [0.2, -0.18]], 0.052, C.white, [0, 0, 0], 0.05);
  k.line([[0.07, 0.24], [-0.07, -0.24]], 0.052, C.sun);
};
const bulb = (k: Kit) => {
  k.add(ball(0.24), C.sun, [0, 0.08, 0], [0, 0, 0], [1, 1, 0.45]);
  k.add(box(0.2, 0.16, 0.12, 0.03), C.sun, [0, -0.14, 0]);
  for (const y of [-0.22, -0.3]) k.add(box(0.2, 0.055, 0.12, 0.025), C.white, [0, y, 0]);
  for (const a of [-1, -0.5, 0, 0.5, 1]) k.add(box(0.045, 0.1, 0.05, 0.02), C.white, [Math.sin(a * 1.3) * 0.37, 0.08 + Math.cos(a * 1.3) * 0.33, 0], [0, 0, -a * 1.3]);
};

// The cup, measured from the top of the pencil. Radius at each height, on the outside.
const CUP: [number, number][] = [[0.24, 0], [0.3, 0.05], [0.3, 0.12], [0.24, 0.17], [0.36, 0.22], [0.58, 0.36], [0.75, 0.6], [0.83, 0.9], [0.86, 1.2], [0.87, 1.38], [0.95, 1.42], [0.96, 1.48], [0.91, 1.52]];
const CUP_Y = 1.42;
export const TROPHY_TOP = CUP_Y + 1.52;
const outside = (y: number) => {
  const i = Math.max(1, CUP.findIndex(([, h]) => h >= y));
  const [r0, y0] = CUP[i - 1];
  const [r1, y1] = CUP[i];
  return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
};

function cup() {
  const inside: [number, number][] = [[0.83, 1.46], [0.8, 1.2], [0.75, 0.9], [0.62, 0.6], [0.35, 0.36], [0.001, 0.3]];
  const smooth = new THREE.SplineCurve(CUP.slice(4, 10).map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24);
  const v = (l: [number, number][]) => l.map(([r, y]) => new THREE.Vector2(r, y));
  const lathe = new THREE.LatheGeometry([...v(CUP.slice(0, 4)), ...smooth, ...v(CUP.slice(10)), ...v(inside)], 64);
  const parts: THREE.BufferGeometry[] = [lathe];
  for (const s of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3(vec([[0.8, 1.22], [1.08, 1.28], [1.3, 1.12], [1.3, 0.84], [1.1, 0.58], [0.84, 0.5], [0.66, 0.5]].map(([x, y]) => [x * s, y])));
    parts.push(new THREE.TubeGeometry(path, 40, 0.088, 14));
  }
  const clean = parts.map((g) => {
    const n = g.toNonIndexed();
    n.deleteAttribute('uv');
    g.dispose();
    return n;
  });
  const all = mergeGeometries(clean);
  clean.forEach((g) => g.dispose());
  return all.translate(0, CUP_Y, 0);
}

/** The star on the cup, drawn as one line that overshoots a little, like a sketch. */
function starLine(turn: number) {
  const tip = (i: number) => {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.2 : 0.43;
    return [Math.cos(a) * r, Math.sin(a) * r + 0.87];
  };
  const corners = Array.from({ length: 11 }, (_, i) => tip(i));
  // The last stroke runs past the first corner.
  corners[10] = [corners[10][0] - 0.045, corners[10][1] + 0.1];
  const pts: number[][] = [];
  corners.slice(0, -1).forEach((a, i) => {
    const b = corners[i + 1];
    for (let t = 0; t < 5; t++) pts.push([a[0] + ((b[0] - a[0]) * t) / 5, a[1] + ((b[1] - a[1]) * t) / 5]);
  });
  pts.push(corners[10]);
  return pts.map(([x, y]) => {
    const r = outside(y) + 0.025;
    const a = x / r + turn;
    return [Math.sin(a) * r, y + CUP_Y, Math.cos(a) * r];
  });
}

/** Everything on the trophy that is not gold: the sketch pad it stands on, the pencil and the star. */
function trophyColour() {
  const k = new Kit();
  k.add(box(1.5, 0.22, 1.24, 0.08), C.ink, [0, 0.11, 0]);
  k.add(box(1.32, 0.06, 1.06, 0.02), C.white, [0, 0.24, 0]);
  // The line the pencil has just drawn on the pad.
  k.line([[0, 0.28, 0], [0.14, 0.28, 0.24], [0.34, 0.28, 0.1], [0.24, 0.28, 0.38], [0.5, 0.28, 0.3], [0.52, 0.28, 0.02]], 0.022, C.cobalt);
  const n = 6;
  k.add(cyl(0.075, 0.012, 0.14, n), C.ink, [0, 0.34, 0], [0, 0, 0], [1, 1, 1], true);
  k.add(cyl(0.25, 0.075, 0.34, n), C.wood, [0, 0.58, 0], [0, 0, 0], [1, 1, 1], true);
  k.add(cyl(0.25, 0.25, 0.62, n), C.tomato, [0, 1.06, 0], [0, 0, 0], [1, 1, 1], true);
  for (const y of [1.33, 1.39]) k.add(cyl(0.28, 0.28, 0.05, 32), C.sun, [0, y, 0]);
  k.line(starLine(0), 0.045, C.tomato);
  k.line(starLine(Math.PI), 0.045, C.cobalt);
  return k.build();
}

function curtain() {
  const w = 46;
  const g = new THREE.PlaneGeometry(w, 13, 460, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, Math.sin(x * 3.6) * 0.42 + Math.sin(x * 1.3 + 1) * 0.16);
  }
  g.computeVertexNormals();
  return g;
}

/** A row of swags across the top of the stage, with a gold hem. */
function valance() {
  const g = new THREE.PlaneGeometry(48, 1, 480, 10);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  const cloth = new THREE.Color(C.tomato);
  const hem = new THREE.Color(C.sun);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const v = 0.5 - p.getY(i); // 0 at the top, 1 at the hem
    const sag = Math.sqrt(Math.abs(Math.sin((x / 2.4) * Math.PI)));
    p.setY(i, 8.4 - v * (1.95 + sag * 0.72));
    p.setZ(i, sag * v * 0.5 + Math.sin(v * 13) * 0.09 * sag);
    const k = v > 0.89 ? hem : cloth;
    c.set([k.r, k.g, k.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

function floor() {
  const k = new Kit();
  for (let i = -20; i <= 20; i++) k.add(box(1.08, 0.1, 18, 0.03), i % 2 ? C.board : C.boardAlt, [i * 1.1, -0.05, 2]);
  return k.build();
}

export function buildModels() {
  return {
    turntable: turntable(),
    floor: floor(),
    curtain: curtain(),
    valance: valance(),
    beam: new THREE.ConeGeometry(Math.tan(0.21) * 17, 17, 48, 1, true).translate(0, -8.5, 0),
    cup: cup(),
    trophy: trophyColour(),
    frames: [frame(C.ink), frame(C.ink)],
    medals: [
      medal({ enamel: C.tomato, ribbon: C.cobalt, stripe: C.cream }, question, speech),
      medal({ enamel: C.cobalt, ribbon: C.tomato, stripe: C.cream }, code, bulb),
    ],
    bulb: ball(0.075, 12),
    paper: new THREE.BoxGeometry(0.15, 0.2, 0.012),
  };
}
export type Models = ReturnType<typeof buildModels>;
