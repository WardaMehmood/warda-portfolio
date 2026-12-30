import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Kit } from './kit';
import { INK, plate, roundRect } from './kit';

const GREEN = '#1c8c77', DEEP = '#0d3b36', CREAM = '#fff6e4', MINT = '#b9e0d2', SUN = '#ffb52e';

// Badge sizes, in world units. The origin of the badge is the slot the clip goes through.
const W = 3.3, H = 4.85, DEPTH = 0.28, SLOT = 0.27;
const CARD_W = 2.94, CARD_H = 4.06, CARD_Y = -2.44;
const HANG = 2.5; // slot to centre of weight
const HARDWARE = 0.98; // slot to the end of the fabric
export const BADGE = { w: W, h: H, middle: SLOT - H / 2 };

const STEP = 1 / 120;
const KNOTS = 11;
const SAMPLES = 34;
const GRAVITY = -30;

export type Print = { name: string; role: string };
export type Talk = { ask: string; answer: string };

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d')!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
/** Breaks a line at spaces so that it fits, and returns the last baseline. Without a target it only measures. */
function wrap(c: CanvasRenderingContext2D | null, text: string, x: number, y: number, width: number, step: number, ruler = c!) {
  let row = '';
  for (const word of text.split(' ')) {
    if (row && ruler.measureText(`${row} ${word}`).width > width) {
      c?.fillText(row, x, y);
      row = word;
      y += step;
    } else row = row ? `${row} ${word}` : word;
  }
  c?.fillText(row, x, y);
  return y;
}

const PW = 1024, PH = Math.round((PW * CARD_H) / CARD_W);

const front = (p: Print, photo: HTMLImageElement) => canvas(PW, PH, (c) => {
  c.fillStyle = CREAM;
  c.fillRect(0, 0, PW, PH);
  const ph = 872;
  c.fillStyle = MINT;
  c.fillRect(0, 0, PW, ph);
  // Head and shoulders, straight from the picture.
  const sx = 96, sw = 856, k = PW / sw, top = 58;
  c.imageSmoothingQuality = 'high';
  c.drawImage(photo, sx, 35, sw, (ph - top) / k, 0, top, PW, ph - top);
  c.fillStyle = INK;
  c.font = '400 122px "Dela Gothic One"';
  const [first, ...rest] = p.name.split(' ');
  c.fillText(first, 62, ph + 148);
  c.fillText(rest.join(' '), 62, ph + 274);
  c.font = '600 64px Figtree';
  c.fillStyle = '#176f5f';
  wrap(c, p.role, 66, ph + 372, 880, 74);
});

/** Draws a question and its answer as large as the card allows. */
function write(c: CanvasRenderingContext2D, { ask, answer }: Talk) {
  c.fillStyle = DEEP;
  c.fillRect(0, 0, PW, PH);
  c.fillStyle = SUN;
  // On one line if a slightly smaller size allows it.
  let title = 98;
  do c.font = `400 ${(title -= 2)}px "Dela Gothic One"`;
  while (title > 80 && c.measureText(ask).width > 890);
  if (c.measureText(ask).width > 890) c.font = '400 96px "Dela Gothic One"';
  const top = wrap(c, ask, 68, 168, 890, 112) + 62;
  c.fillRect(72, top, 150, 14);
  c.fillStyle = CREAM;
  const room = PH - 84 - (top + 60);
  let size = 116, rows = 0;
  do {
    size -= 4;
    c.font = `600 ${size}px Figtree`;
    rows = wrap(null, answer, 0, 0, 892, 1, c) + 1;
  } while (size > 72 && rows * size * 1.22 > room);
  wrap(c, answer, 68, top + 60 + size * 0.92, 892, size * 1.22);
}

const weave = (name: string) => {
  const t = canvas(1024, 128, (c) => {
    c.fillStyle = GREEN;
    c.fillRect(0, 0, 1024, 128);
    for (let y = 0; y < 128; y += 4) for (let x = (y / 4) % 2 ? 4 : 0; x < 1024; x += 8) {
      c.fillStyle = (x / 4 + y / 4) % 4 < 2 ? 'rgba(255,255,255,.13)' : 'rgba(0,30,25,.2)';
      c.fillRect(x, y, 4, 3);
    }
    c.fillStyle = DEEP;
    c.fillRect(0, 7, 1024, 7);
    c.fillRect(0, 114, 1024, 7);
    c.fillStyle = CREAM;
    c.font = '400 56px "Dela Gothic One"';
    c.textAlign = 'center';
    c.fillText(name, 512, 85);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

// Corners of the band's cross-section, one pair for each of its four sides.
const SIDES = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];

/** A flat woven band that follows a curve. The buffers are reused every frame. */
class Band {
  geo = new THREE.BufferGeometry();
  mesh: THREE.Mesh;
  private pos = new Float32Array(SAMPLES * 8 * 3);
  private nor = new Float32Array(SAMPLES * 8 * 3);
  private uv = new Float32Array(SAMPLES * 8 * 2);
  constructor(mat: THREE.Material) {
    const index: number[] = [];
    for (let i = 0; i < SAMPLES - 1; i++) for (let s = 0; s < 4; s++) {
      const a = i * 8 + s * 2, b = a + 1, c = a + 8, d = a + 9;
      index.push(a, c, b, b, c, d);
    }
    const attr = (name: string, array: Float32Array, n: number) => this.geo.setAttribute(name, new THREE.BufferAttribute(array, n).setUsage(THREE.DynamicDrawUsage));
    attr('position', this.pos, 3);
    attr('normal', this.nor, 3);
    attr('uv', this.uv, 2);
    this.geo.setIndex(index);
    this.mesh = new THREE.Mesh(this.geo, mat);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
  }
  ring(i: number, p: THREE.Vector3, w: THREE.Vector3, n: THREE.Vector3, half: number, thick: number, along: number) {
    for (let s = 0; s < 4; s++) {
      const side = SIDES[s];
      const fx = s === 1 ? 1 : s === 3 ? -1 : 0, fz = s === 0 ? 1 : s === 2 ? -1 : 0;
      for (let e = 0; e < 2; e++) {
        const x = side[e * 2] * half, z = side[e * 2 + 1] * thick, o = i * 8 + s * 2 + e;
        this.pos[o * 3] = p.x + w.x * x + n.x * z;
        this.pos[o * 3 + 1] = p.y + w.y * x + n.y * z;
        this.pos[o * 3 + 2] = p.z + w.z * x + n.z * z;
        this.nor[o * 3] = w.x * fx + n.x * fz;
        this.nor[o * 3 + 1] = w.y * fx + n.y * fz;
        this.nor[o * 3 + 2] = w.z * fx + n.z * fz;
        this.uv[o * 2] = along;
        this.uv[o * 2 + 1] = s === 0 ? e : s === 2 ? 1 - e : 0.02;
      }
    }
  }
  done() {
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = this.geo.attributes.uv.needsUpdate = true;
  }
}

export type Hand = { held: boolean; x: number; y: number; nearX: number; nearY: number; push: number };

export function createLanyard(kit: Kit, print: Print, photo: HTMLImageElement, talk: Talk[], turned: number) {
  const group = new THREE.Group();
  const { keep, std, add } = kit;

  const plastic = std({ color: GREEN, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const steel = std({ color: '#cfd3d6', metalness: 1, roughness: 0.24, envMapIntensity: 0.72 });
  const fabric = std({ map: keep(weave(print.name)), roughness: 0.92, envMapIntensity: 0.08 });
  const paper = (map: THREE.Texture) => std({ map: keep(map), roughness: 0.8, envMapIntensity: 0.05 });

  // Holder: a frame around both faces, a core between them, and a slot for the clip.
  const body = new THREE.Group();
  const spin = new THREE.Group();
  body.add(spin);
  group.add(body);
  const middle = BADGE.middle;
  const rim = roundRect(new THREE.Shape(), W, H, 0.36, 0, middle);
  rim.holes.push(roundRect(new THREE.Path(), CARD_W, CARD_H, 0.17, 0, CARD_Y), roundRect(new THREE.Path(), 0.92, 0.17, 0.084, 0, -0.005));
  add(plate(rim, DEPTH, 0.055), plastic, spin);
  add(new RoundedBoxGeometry(CARD_W + 0.06, CARD_H + 0.06, 0.13, 2, 0.02), plastic, spin, 0, CARD_Y);
  const face = new THREE.ShapeGeometry(roundRect(new THREE.Shape(), CARD_W, CARD_H, 0.17), 10);
  const at = face.attributes.position, uv = face.attributes.uv;
  for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / CARD_W + 0.5, at.getY(i) / CARD_H + 0.5);
  const one = add(face, paper(front(print, photo)), spin, 0, CARD_Y, 0.071);
  const page = canvas(PW, PH, (c) => write(c, talk[0]));
  const pen = (page.image as HTMLCanvasElement).getContext('2d')!;
  let written = 0;
  const two = add(face, paper(page), spin, 0, CARD_Y, -0.071);
  two.rotation.y = Math.PI;
  one.castShadow = two.castShadow = false;

  // Clip: hook through the slot, swivel, and the crimp that holds the fabric.
  const clip = new THREE.Group();
  const hook = new THREE.Group();
  group.add(clip);
  clip.add(hook);
  const bend = new THREE.CatmullRomCurve3([[0, 0.44, 0], [0, 0.35, 0.13], [0, 0.12, 0.24], [0, -0.09, 0.19], [0, -0.15, 0], [0, -0.07, -0.19], [0, 0.12, -0.23], [0, 0.29, -0.13]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
  add(new THREE.TubeGeometry(bend, 30, 0.05, 10), steel, hook);
  add(new THREE.CylinderGeometry(0.1, 0.135, 0.16, 20), steel, hook, 0, 0.47);
  add(new THREE.CylinderGeometry(0.075, 0.075, 0.2, 16), steel, clip, 0, 0.6);
  add(new RoundedBoxGeometry(0.74, 0.36, 0.24, 4, 0.07), steel, clip, 0, 0.84);

  const bands = [new Band(fabric), new Band(fabric)];
  for (const b of bands) {
    group.add(b.mesh);
    keep(b.geo);
  }

  // Rope: points joined by fixed lengths, with the badge's weight at the end.
  const knots = Array.from({ length: KNOTS }, () => new THREE.Vector3());
  const weight = new THREE.Vector3();
  const all = [...knots, weight];
  const before = all.map(() => new THREE.Vector3());
  const anchor = new THREE.Vector3();
  let length = 4, stretch = 1, stretchV = 0, yaw = turned * Math.PI - 0.16, yawV = 0, time = 0, left = 0, tiltX = 0;
  const grabbed = new THREE.Vector3();
  let wasHeld = false, bias = 0;

  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), t = new THREE.Vector3(), wide = new THREE.Vector3(), nrm = new THREE.Vector3(), p = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion();
  const curve = new THREE.CatmullRomCurve3(knots, false, 'centripetal');
  const centre = new THREE.Vector3();

  const pose = (angle: number) => {
    const sx = Math.sin(angle), cy = -Math.cos(angle);
    all.forEach((k, i) => {
      const d = i < KNOTS ? (length * i) / (KNOTS - 1) : length + HANG;
      k.set(anchor.x + sx * d, anchor.y + cy * d, 0);
      before[i].copy(k);
    });
  };
  const join = (a: number, b: number, len: number, wa: number, wb: number) => {
    v.subVectors(all[b], all[a]);
    const d = v.length() || 1e-6;
    v.multiplyScalar((d - len) / d / (wa + wb || 1));
    all[a].addScaledVector(v, wa);
    all[b].addScaledVector(v, -wb);
  };

  const simulate = (hand: Hand) => {
    time += STEP;
    const reach = length + HANG;
    if (hand.held) {
      if (!wasHeld) grabbed.set(hand.x - weight.x, hand.y - weight.y, 0);
      v.set(hand.x - grabbed.x, hand.y - grabbed.y, 0.35).sub(anchor);
      // The further it is pulled, the harder the strap resists.
      const d = v.length(), over = d / reach - 1;
      if (over > 0) v.multiplyScalar((reach * (1 + 0.34 * (1 - Math.exp(-over / 0.34)))) / d);
      stretch = Math.max(1, v.length() / reach);
      stretchV = 0;
      v.add(anchor);
      before[KNOTS].copy(weight);
      weight.lerp(v, 0.16);
    } else {
      if (wasHeld) {
        v.subVectors(weight, before[KNOTS]).clampLength(0, 0.11);
        before[KNOTS].copy(weight).sub(v);
      }
      stretchV += ((1 - stretch) * 260 - stretchV * 6.5) * STEP;
      stretch = Math.max(0.93, stretch + stretchV * STEP);
    }
    wasHeld = hand.held;
    const breeze = Math.sin(time * 0.9) * 0.4 + Math.sin(time * 0.53 + 2) * 0.28;
    for (let i = 1; i < all.length; i++) {
      if (hand.held && i === KNOTS) continue;
      v.subVectors(all[i], before[i]).multiplyScalar(i === KNOTS ? 0.9972 : 0.99);
      before[i].copy(all[i]);
      all[i].add(v);
      all[i].y += GRAVITY * STEP * STEP;
      if (i === KNOTS) all[i].x += (breeze + hand.push) * STEP * STEP;
    }
    const seg = (length * stretch) / (KNOTS - 1), wEnd = hand.held ? 0 : 0.1;
    for (let k = 0; k < 16; k++) {
      join(KNOTS - 1, KNOTS, HANG, 1, wEnd);
      for (let i = KNOTS - 2; i >= 0; i--) join(i, i + 1, seg, i ? 1 : 0, i === KNOTS - 2 ? 0.45 : 1);
    }
    const side = all[KNOTS - 1].x - before[KNOTS - 1].x;
    yawV += (-side * 26 - (yaw - bias) * 42 - yawV * 5.2) * STEP;
    yaw += yawV * STEP;
  };

  return {
    group,
    weight,
    /** Middle of the badge and the direction it hangs from, for things that bump into it. */
    centre,
    up,
    /** Where the strap is fixed, and how far below it the badge hangs. */
    place(x: number, top: number, middleY: number, angle: number | null) {
      p.copy(anchor);
      anchor.set(x, top + 0.6, 0);
      length = Math.max(1.4, anchor.y - (middleY - middle));
      if (angle !== null) return pose(angle);
      p.subVectors(anchor, p);
      all.forEach((k, i) => {
        k.add(p);
        before[i].add(p);
      });
    },
    /** A push, in units per second. */
    kick(x: number, y: number) {
      if (wasHeld) return;
      before[KNOTS].x -= x * STEP;
      before[KNOTS].y -= y * STEP;
    },
    /** Extra spin, in radians per second. */
    twist(v: number) {
      yawV += v;
    },
    /** How far the badge still has to turn. */
    ahead: (turns: number) => turns * Math.PI - 0.16 - yaw,
    step(dt: number, hand: Hand, turns: number, answer: number, still: boolean) {
      const goal = turns * Math.PI - 0.16;
      if (still) {
        if (hand.held) for (let i = 0; i < 3; i++) simulate(hand);
        else {
          pose(0);
          stretch = 1;
          wasHeld = false;
        }
        yaw = goal;
        yawV = 0;
      } else {
        bias = goal + hand.nearX * 0.32;
        tiltX += (hand.nearY - tiltX) * (1 - Math.exp(-dt * 5));
        left = Math.min(left + dt, 0.07);
        for (; left >= STEP; left -= STEP) simulate(hand);
      }

      // The new answer is written while the picture side faces the visitor, so nobody sees it change.
      if (answer !== written && (Math.cos(yaw) > 0.1 || Math.abs(goal - yaw) < 0.3)) {
        written = answer;
        write(pen, talk[answer]);
        page.needsUpdate = true;
      }

      const slotAt = knots[KNOTS - 1];
      up.subVectors(slotAt, weight).normalize();
      centre.copy(slotAt).addScaledVector(up, middle);
      body.position.copy(slotAt);
      body.quaternion.setFromUnitVectors(Y, up).multiply(q.setFromAxisAngle(X, -tiltX * 0.12));
      spin.rotation.y = yaw;

      curve.updateArcLengths();
      const total = curve.getLength();
      const end = Math.max(0.2, 1 - HARDWARE / total);
      curve.getPointAt(end, p);
      t.subVectors(p, slotAt).normalize();
      clip.position.copy(slotAt);
      clip.quaternion.setFromUnitVectors(Y, t);
      hook.rotation.y = yaw;

      for (let i = 0; i < SAMPLES; i++) {
        const f = i / (SAMPLES - 1), u = Math.min(1, f * (end + 0.14 / total));
        curve.getPointAt(u, p);
        curve.getTangentAt(u, t);
        wide.set(-t.y, t.x, 0);
        if (wide.lengthSq() < 1e-4) wide.set(1, 0, 0);
        wide.normalize();
        nrm.crossVectors(t, wide).normalize();
        const open = Math.pow(1 - f, 1.25);
        for (let b = 0; b < 2; b++) {
          const s = b ? 1 : -1;
          v.copy(p).addScaledVector(wide, s * open * 0.78).addScaledVector(nrm, s * (0.035 + open * 0.1));
          bands[b].ring(i, v, wide, nrm, 0.29, 0.024, (b ? 0.37 : 0) + (f * length) / 4.4);
        }
      }
      bands[0].done();
      bands[1].done();
    },
  };
}
