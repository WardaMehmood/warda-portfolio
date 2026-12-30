import {
  BufferGeometry, CatmullRomCurve3, CylinderGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshStandardMaterial, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { blocks } from './blocks';

type Tick = (time: number, on: number) => void;
type Maker = (g: Group, color: string, w: number, h: number) => Tick | void;

const WHITE = '#fffaf0';
const INK = '#1c1a22';
const SUN = '#ffb52e';
const RED = '#d2351a';

const materials = new Map<string, MeshStandardMaterial>();
const mat = (color: string) => {
  if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.62 }));
  return materials.get(color)!;
};
const put = (parent: Object3D, geometry: BufferGeometry, color: string, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};
const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** A flat outline pushed into a thick, soft-edged piece, centred on z. */
const slab = (shape: Shape, depth: number, soft = 0.1) =>
  new ExtrudeGeometry(shape, {
    depth: depth - soft * 2, bevelSize: soft, bevelOffset: -soft, bevelThickness: soft, bevelSegments: 4, curveSegments: 28,
  }).translate(0, 0, soft - depth / 2);

/** A round bar with round ends along straight stretches. */
const bar = (points: number[][], r: number) => {
  const parts: BufferGeometry[] = points.map(([x, y]) => new SphereGeometry(r, 14, 10).translate(x, y, 0));
  for (let i = 1; i < points.length; i++) {
    const ends = [points[i - 1], points[i]].map(([x, y]) => new Vector3(x, y, 0));
    parts.push(new TubeGeometry(new CatmullRomCurve3(ends), 1, r, 14));
  }
  return mergeGeometries(parts);
};
const button = (r: number, d: number) => new CylinderGeometry(r * 0.92, r, d, 28).rotateX(Math.PI / 2);

const drum = (r: number, h: number, soft: number) => {
  const p = [new Vector2(0, 0)];
  const corner = (y: number, from: number) => {
    for (let i = 0; i <= 6; i++) {
      const a = from + (i / 12) * Math.PI;
      p.push(new Vector2(r - soft + Math.cos(a) * soft, y + Math.sin(a) * soft));
    }
  };
  corner(soft, -Math.PI / 2);
  corner(h - soft, 0);
  p.push(new Vector2(0, h));
  return new LatheGeometry(p, 72);
};

const makers: Record<string, Maker> = {
  // An arch from a toy box, with a heart sheltered inside.
  Alkhidmat(g, color, w, h) {
    const s = new Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(-1.02, 0);
    s.lineTo(-1.02, 0.28);
    s.absarc(0, 0.28, 1.02, Math.PI, 0, true);
    s.lineTo(1.02, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h);
    s.lineTo(-w / 2, h);
    s.closePath();
    put(g, slab(s, 2.3, 0.1), color);
    const o = new Shape();
    o.moveTo(0, 0);
    o.bezierCurveTo(-0.35, 0.28, -0.62, 0.5, -0.62, 0.8);
    o.bezierCurveTo(-0.62, 1.16, -0.14, 1.22, 0, 0.88);
    o.bezierCurveTo(0.14, 1.22, 0.62, 1.16, 0.62, 0.8);
    o.bezierCurveTo(0.62, 0.5, 0.35, 0.28, 0, 0);
    const heart = put(g, slab(o, 0.6, 0.1), RED, 0, 0.03, 0.95);
    return (t, on) => heart.scale.setScalar(1 + on * 0.09 * Math.max(0, Math.sin(t * 5)) ** 3);
  },

  // A round drum with a paper plane flying laps around it.
  FlyRank(g, color, w, h) {
    put(g, drum(w / 2, h, 0.14), color);
    const dashes = Array.from({ length: 12 }, (_, i) =>
      box(0.44, 0.1, 0.08, 0.04).translate(0, h / 2, w / 2).rotateY((i / 12) * Math.PI * 2));
    put(g, mergeGeometries(dashes), WHITE);
    const nose = [0, 0, 0.95];
    const keel = [0, -0.36, -0.52];
    const inL = [-0.1, 0.02, -0.6];
    const inR = [0.1, 0.02, -0.6];
    const paper = new BufferGeometry();
    paper.setAttribute('position', new Float32BufferAttribute(
      [nose, [-0.72, 0.16, -0.68], inL, nose, inR, [0.72, 0.16, -0.68], nose, inL, keel, nose, keel, inR].flat(), 3));
    paper.computeVertexNormals();
    const orbit = new Group();
    g.add(orbit);
    const plane = put(orbit, paper, WHITE, 0, h / 2 + 0.1, w / 2 + 0.55);
    plane.material = new MeshStandardMaterial({ color: WHITE, roughness: 0.7, side: DoubleSide, emissive: WHITE, emissiveIntensity: 0.22 });
    plane.rotation.order = 'YXZ';
    plane.rotation.set(-0.12, Math.PI / 2, -0.8);
    plane.scale.setScalar(1.35);
    orbit.rotation.y = 0.2;
    let before = 0;
    return (t, on) => {
      orbit.rotation.y += Math.min(t - before, 0.1) * (0.3 + on * 0.7);
      before = t;
      plane.position.y = h / 2 + 0.1 + Math.sin(t * 2) * 0.05;
    };
  },

  // An eight-sided block with a broadcast mast sending signals.
  ISPR(g, color, w, h) {
    const a = w / 2;
    const c = 0.5;
    const d = 1.05;
    const s = new Shape();
    [[-a, -d + c], [-a + c, -d], [a - c, -d], [a, -d + c], [a, d - c], [a - c, d], [-a + c, d], [-a, d - c]]
      .forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    put(g, slab(s, h, 0.08).rotateX(-Math.PI / 2), color, 0, h / 2);
    const front = new Group();
    front.position.set(0, 0, d + 0.05);
    g.add(front);
    put(front, mergeGeometries([
      bar([[-0.3, 0.3], [0, 1.12], [0.3, 0.3]], 0.065), bar([[-0.24, 0.48], [0.24, 0.48]], 0.05), bar([[-0.14, 0.76], [0.14, 0.76]], 0.05),
    ]), WHITE);
    put(front, new SphereGeometry(0.15, 20, 14), RED, 0, 1.2);
    const [near, wide] = [0.38, 0.68].map((r) => {
      const arc = () => new TorusGeometry(r, 0.06, 8, 20, Math.PI / 2).rotateZ(-Math.PI / 4);
      return put(front, mergeGeometries([arc(), arc().rotateZ(Math.PI)]), SUN, 0, 1.12);
    });
    return (t, on) => {
      near.scale.setScalar(1 + on * 0.1 * Math.sin(t * 6));
      wide.scale.setScalar(1 + on * 0.07 * Math.sin(t * 6 - 1.2));
    };
  },

  // A game pad whose grips hang over the block below.
  Zynvex(g, color, w, h) {
    const a = w / 2;
    const s = new Shape();
    s.moveTo(-1.45, 0.02);
    s.lineTo(1.45, 0.02);
    s.bezierCurveTo(1.5, -0.35, 1.62, -0.78, 1.95, -0.78);
    s.bezierCurveTo(2.42, -0.78, a + 0.16, 0.1, a, 0.75);
    s.bezierCurveTo(a - 0.08, 1.25, a - 0.25, h, a - 0.7, h);
    s.lineTo(-a + 0.7, h);
    s.bezierCurveTo(-a + 0.25, h, -a + 0.08, 1.25, -a, 0.75);
    s.bezierCurveTo(-a - 0.16, 0.1, -2.42, -0.78, -1.95, -0.78);
    s.bezierCurveTo(-1.62, -0.78, -1.5, -0.35, -1.45, 0.02);
    put(g, slab(s, 1.7, 0.16), color);
    const z = 0.88;
    put(g, mergeGeometries([
      box(0.78, 0.26, 0.2, 0.06).translate(-1.28, 0.94, 0), box(0.26, 0.78, 0.2, 0.06).translate(-1.28, 0.94, 0),
      box(0.5, 0.12, 0.1, 0.05).translate(0, 1.15, 0),
    ]), WHITE, 0, 0, z);
    const keys = ([[1.28, 1.21, SUN], [1.56, 0.93, RED], [1.28, 0.65, WHITE], [1, 0.93, '#8ccbd6']] as const)
      .map(([x, y, c]) => put(g, button(0.15, 0.22), c, x, y, z));
    put(g, mergeGeometries([-0.48, 0.48].map((x) => button(0.32, 0.14).translate(x, 0.5, 0))), INK, 0, 0, z);
    put(g, mergeGeometries([-0.48, 0.48].map((x) => button(0.22, 0.2).translate(x, 0.5, 0))), '#5a5568', 0, 0, z + 0.12);
    return (t, on) => keys.forEach((k, i) => (k.position.z = z - on * 0.08 * Math.max(0, Math.sin(t * 5 - i * 1.57)) ** 4));
  },

  // A browser window with a small page in it.
  'Apex IT Solution'(g, color, w, h) {
    const z = 0.75;
    put(g, box(w, h, 1.5, 0.2), color, 0, h / 2);
    put(g, box(w - 0.4, h - 0.4, 0.12, 0.05), WHITE, 0, h / 2, z);
    put(g, box(w - 0.4, 0.36, 0.2, 0.05), INK, 0, h - 0.38, z);
    [RED, SUN, '#25a58c'].forEach((c, i) => put(g, button(0.08, 0.06), c, -w / 2 + 0.45 + i * 0.24, h - 0.38, z + 0.11));
    put(g, box(1.2, 0.98, 0.14, 0.05), '#2b3fd6', -0.82, 0.86, z + 0.05);
    put(g, new SphereGeometry(0.2, 20, 14).scale(1, 1, 0.5), SUN, -0.56, 1.06, z + 0.12);
    put(g, box(1.25, 0.18, 0.1, 0.05), INK, 0.7, 1.26, z + 0.05);
    put(g, box(0.95, 0.12, 0.1, 0.04), '#b9b2a6', 0.55, 1.0, z + 0.05);
    const press = put(g, box(0.8, 0.32, 0.16, 0.07), RED, 0.47, 0.6, z + 0.06);
    const p = new Shape();
    [[0, 0], [0, -0.56], [0.13, -0.44], [0.24, -0.66], [0.35, -0.6], [0.25, -0.39], [0.42, -0.37]]
      .forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    const cursor = put(g, slab(p, 0.12, 0.02), INK, 0.7, 0.6, z + 0.26);
    return (t, on) => {
      const click = on * Math.max(0, Math.sin(t * 3)) ** 8;
      cursor.position.z = z + 0.26 - click * 0.06;
      press.scale.z = 1 - click * 0.5;
    };
  },
};

function build() {
  const plinth = new Group();
  put(plinth, drum(3.1, 0.36, 0.12), '#f3cf8e');
  return {
    plinth,
    blocks: blocks.map(({ place, look }) => {
      const group = new Group();
      const make = makers[place];
      const tick = make?.(group, look.color, look.width, look.height) || undefined;
      if (!make) put(group, box(look.width, look.height, 2, 0.16), look.color, 0, look.height / 2);
      return { group, tick };
    }),
  };
}

let models: ReturnType<typeof build> | undefined;
/** Every block stands on y = 0, is centred on x and z, and faces +z. Built once and reused each time the canvas opens. */
export const buildModels = () => (models ??= build());
