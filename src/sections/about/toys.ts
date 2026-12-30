import * as THREE from 'three';
import { INK, plate, roundRect, type Kit } from './kit';
import { BADGE } from './lanyard';

const TOMATO = '#e04526', COBALT = '#3448e0', GREEN = '#1c8c77', CREAM = '#fff6e4', SKY = '#a4dcdc', WOOD = '#f3cd97';

/** What the visitor did to the toys. Kept by the section, so it survives scrolling away. */
export type ToyState = { on: boolean; level: number };

type Toy = {
  g: THREE.Group;
  r: number;
  rest: [number, number, number];
  home: THREE.Vector2;
  x: number; y: number; z: number;
  vx: number; vy: number;
  turn: THREE.Vector3; // rotation on top of the resting pose
  spin: THREE.Vector3;
  phase: number;
  born: number;
  lost: number; // seconds spent away from home and going nowhere
  over: boolean; // on its way home in front of everything else
  act(): void;
  tick(dt: number, still: boolean): void;
};

const poly = (...xy: number[]) => {
  const s = new THREE.Shape();
  for (let i = 0; i < xy.length; i += 2) i ? s.lineTo(xy[i], xy[i + 1]) : s.moveTo(xy[i], xy[i + 1]);
  s.closePath();
  return s;
};
const heart = (k: number) => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9 * k);
  s.bezierCurveTo(-1.5 * k, 0.1 * k, -k, 1.1 * k, 0, 0.45 * k);
  s.bezierCurveTo(k, 1.1 * k, 1.5 * k, 0.1 * k, 0, -0.9 * k);
  return s;
};
const TAU = Math.PI * 2;

// Homes as fractions of the free area around the badge, in the order the toys are made below.
const HOMES = {
  wide: [[0.09, 0.2], [0.855, 0.2], [0.08, 0.52], [0.87, 0.53], [0.1, 0.85], [0.85, 0.86], [0.48, 0.905]],
  tall: [[0.14, 0.27], [0.85, 0.27], [0.13, 0.57], [0.87, 0.56], [0.17, 0.86], [0.84, 0.86], [0.5, 0.93]],
};

export function createToys(kit: Kit, state: ToyState) {
  const group = new THREE.Group();
  const { add, std } = kit;
  const paints = new Map<string, THREE.Material>();
  const paint = (c: string) => {
    if (!paints.has(c)) paints.set(c, std({ color: c, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }));
    return paints.get(c)!;
  };
  const toys: Toy[] = [];
  const nothing = () => {};
  const toy = (r: number, rest: [number, number, number], build: (g: THREE.Group, self: Toy) => Partial<Pick<Toy, 'act' | 'tick'>>) => {
    const g = new THREE.Group();
    const self: Toy = { g, r, rest, home: new THREE.Vector2(), x: 0, y: 0, z: 0.35, vx: 0, vy: 0, turn: new THREE.Vector3(), spin: new THREE.Vector3(), phase: toys.length * 1.7, born: -1, lost: 0, over: false, act: nothing, tick: nothing };
    Object.assign(self, { act: () => { self.spin.y += 13; } }, build(g, self));
    group.add(g);
    toys.push(self);
  };
  const bar = (w: number, h: number, d: number, r: number, b = 0.07) => plate(roundRect(new THREE.Shape(), w, h, r), d, b);
  const ease = (a: number, b: number, k: number, dt: number, still: boolean) => (still ? b : a + (b - a) * (1 - Math.exp(-k * dt)));

  // Pointer arrow
  toy(0.8, [-0.15, 0.4, 0.12], (g) => {
    add(plate(poly(-0.56, 0.88, -0.56, -0.72, -0.17, -0.38, 0.1, -1, 0.45, -0.85, 0.18, -0.24, 0.68, -0.2), 0.42, 0.09), paint(CREAM), g);
    return {};
  });
  // Angle brackets and slash
  toy(0.95, [0.1, -0.42, 0.08], (g) => {
    const chevron = poly(0.2, 0.55, 0.46, 0.3, 0.1, 0, 0.46, -0.3, 0.2, -0.55, -0.4, 0);
    add(plate(chevron, 0.4, 0.08), paint(COBALT), g, -0.72);
    const other = add(plate(chevron, 0.4, 0.08), paint(COBALT), g, 0.72);
    other.rotation.z = Math.PI;
    add(plate(poly(-0.33, -0.7, -0.06, -0.7, 0.33, 0.7, 0.06, 0.7), 0.4, 0.08), paint(TOMATO), g);
    return {};
  });
  // Button that presses
  toy(0.98, [-0.32, 0.45, -0.1], (g, self) => {
    add(bar(2, 1.42, 0.34, 0.5, 0.09), paint(INK), g, 0, 0, -0.15);
    const cap = new THREE.Group();
    g.add(cap);
    add(bar(1.74, 1.16, 0.5, 0.42, 0.13), paint(TOMATO), cap);
    add(plate(heart(0.36), 0.16, 0.04), paint(CREAM), cap, 0, 0, 0.29);
    cap.position.z = 0.26;
    let press = 0;
    return {
      act: () => { press = 1; self.spin.x -= 2.5; },
      tick: (dt, still) => {
        press = Math.max(0, press - dt * 3.2);
        cap.position.z = ease(cap.position.z, press > 0.35 ? 0.02 : 0.26, 24, dt, still);
      },
    };
  });
  // Pencil
  toy(0.85, [0.2, 0.25, -0.62], (g) => {
    const stick = (r1: number, r2: number, l: number, y: number, c: string) => {
      const m = new THREE.CylinderGeometry(r1, r2, l, 6).toNonIndexed();
      m.computeVertexNormals();
      add(m, paint(c), g, 0, y);
    };
    stick(0.27, 0.27, 1.5, 0.1, COBALT);
    stick(0.27, 0.1, 0.44, -0.87, WOOD);
    stick(0.1, 0.01, 0.2, -1.19, INK);
    stick(0.29, 0.29, 0.2, 0.94, CREAM);
    stick(0.25, 0.27, 0.3, 1.18, TOMATO);
    return {};
  });
  // Switch that flips
  toy(0.98, [-0.25, 0.35, 0.16], (g, self) => {
    add(bar(2.15, 1.14, 0.42, 0.57, 0.11), paint(CREAM), g);
    const track = std({ color: INK, roughness: 0.6 });
    add(bar(1.78, 0.78, 0.08, 0.39, 0.03), track, g, 0, 0, 0.21);
    const knob = add(new THREE.SphereGeometry(0.41, 32, 20).scale(1, 1, 0.8), paint(TOMATO), g, state.on ? 0.5 : -0.5, 0, 0.36);
    const off = new THREE.Color(INK), on = new THREE.Color(GREEN);
    track.color.copy(state.on ? on : off);
    return {
      act: () => { state.on = !state.on; self.spin.y += state.on ? 3 : -3; },
      tick: (dt, still) => {
        knob.position.x = ease(knob.position.x, state.on ? 0.5 : -0.5, 13, dt, still);
        track.color.lerp(state.on ? on : off, still ? 1 : 1 - Math.exp(-dt * 10));
      },
    };
  });
  // Slider
  toy(1, [-0.3, -0.4, -0.14], (g, self) => {
    add(bar(2.25, 0.94, 0.38, 0.32, 0.1), paint(GREEN), g);
    add(bar(1.72, 0.2, 0.08, 0.1, 0.03), paint(INK), g, 0, 0, 0.2);
    const grip = add(new THREE.CylinderGeometry(0.29, 0.33, 0.4, 32).rotateX(Math.PI / 2), paint(CREAM), g, (state.level - 1) * 0.58, 0, 0.36);
    return {
      act: () => { state.level = (state.level + 1) % 3; self.spin.z -= 2.2; },
      tick: (dt, still) => { grip.position.x = ease(grip.position.x, (state.level - 1) * 0.58, 11, dt, still); },
    };
  });
  // Speech bubble with three hopping dots
  toy(0.9, [-0.12, 0.3, -0.06], (g) => {
    const s = new THREE.Shape();
    const w = 0.92, h = 0.56, r = 0.36;
    s.moveTo(-w + r, h);
    s.lineTo(w - r, h).absarc(w - r, h - r, r, Math.PI / 2, 0, true);
    s.lineTo(w, -h + r).absarc(w - r, -h + r, r, 0, -Math.PI / 2, true);
    s.lineTo(-0.05, -h).lineTo(-0.5, -1).lineTo(-0.48, -h).lineTo(-w + r, -h);
    s.absarc(-w + r, -h + r, r, -Math.PI / 2, -Math.PI, true);
    s.lineTo(-w, h - r).absarc(-w + r, h - r, r, Math.PI, Math.PI / 2, true);
    add(plate(s, 0.44, 0.1), paint(SKY), g);
    const ball = new THREE.SphereGeometry(0.14, 20, 14);
    const dots = [-0.42, 0, 0.42].map((x) => add(ball, paint(INK), g, x, 0, 0.22));
    let hop = 0;
    return {
      act: () => { hop = 1.6; },
      tick: (dt, still) => {
        hop = Math.max(0, hop - dt);
        dots.forEach((d, i) => { d.position.y = still ? 0 : Math.max(0, Math.sin((1.6 - hop) * 9 - i * 0.9)) * 0.22 * Math.min(1, hop * 2); });
      },
    };
  });

  let size = 1, time = 0, held: Toy | null = null;
  const edge = { left: -6, right: 6, y: 4 };

  const move = (dt: number, hand: { x: number; y: number; vx: number; vy: number; free: boolean }, badge: { centre: THREE.Vector3; up: THREE.Vector3 }, bump: (x: number, y: number) => void) => {
    for (const t of toys) {
      if (t.born < 0) continue;
      if (t === held) {
        t.vx = (hand.x - t.x) * 16;
        t.vy = (hand.y - t.y) * 16;
      } else {
        const hx = t.home.x + Math.sin(time * 0.6 + t.phase) * 0.14, hy = t.home.y + Math.sin(time * 0.85 + t.phase * 2) * 0.18;
        t.vx += ((hx - t.x) * 9 - t.vx * 1.9) * dt;
        t.vy += ((hy - t.y) * 9 - t.vy * 1.9) * dt;
        // A moving pointer brushes them aside. A slow one can still catch them.
        if (hand.free) {
          const dx = t.x - hand.x, dy = t.y - hand.y, d = Math.hypot(dx, dy) || 1e-3, reach = t.r * size + 0.9;
          const speed = Math.min(14, Math.hypot(hand.vx, hand.vy));
          if (d < reach && speed > 1) {
            const f = (1 - d / reach) * speed * 11 * dt;
            t.vx += (dx / d) * f;
            t.vy += (dy / d) * f;
            t.spin.y += hand.vx * dt * 1.1;
            t.spin.x -= hand.vy * dt * 1.1;
          }
        }
      }
      const v = Math.hypot(t.vx, t.vy), away = Math.hypot(t.home.x - t.x, t.home.y - t.y);
      // Stuck behind the badge or another toy: float home in front of them.
      t.lost = t !== held && away > 1.1 && v < 1.8 ? t.lost + dt : 0;
      if (t.lost > 0.5) t.over = true;
      if (away < 0.5 || t === held) t.over = false;
      if (v > 24) {
        t.vx *= 24 / v;
        t.vy *= 24 / v;
      }
      t.x += t.vx * dt;
      t.y += t.vy * dt;

      // Soft walls at the edges of the section, and in front of the text.
      if (t !== held && (t.x > edge.right ? t.vx > 0 : t.x < edge.left && t.vx < 0)) {
        t.vx *= -0.6;
        t.spin.y -= t.vx * 0.6;
      }
      if (Math.abs(t.y) > edge.y && t.y * t.vy > 0) {
        t.vy *= -0.6;
        t.spin.x += t.vy * 0.6;
      }

      // The badge is a tilted box.
      const { centre, up } = badge, r = t.r * size * 0.92;
      const px = t.x - centre.x, py = t.y - centre.y;
      const lx = px * up.y - py * up.x, ly = px * up.x + py * up.y;
      const qx = THREE.MathUtils.clamp(lx, -BADGE.w / 2, BADGE.w / 2), qy = THREE.MathUtils.clamp(ly, -BADGE.h / 2, BADGE.h / 2);
      let ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey), sink = r - d;
      if (d < 1e-3) {
        ex = Math.sign(lx) || 1;
        ey = 0;
        d = 1;
        sink = r + BADGE.w / 2 - Math.abs(lx);
      }
      if (sink > 0 && t.born > 0.9 && !t.over) {
        const nx = (ex * up.y + ey * up.x) / d, ny = (ey * up.y - ex * up.x) / d;
        t.x += nx * sink * 0.35;
        t.y += ny * sink * 0.35;
        const into = t.vx * nx + t.vy * ny;
        if (into < 0) {
          t.vx -= nx * into * 1.5;
          t.vy -= ny * into * 1.5;
          t.spin.y += ny * into * 0.5 - nx * into * 0.5;
        }
        bump((nx * (into < 0 ? into : 0) - nx * sink) * 0.12, (ny * (into < 0 ? into : 0) - ny * sink) * 0.12);
        t.vx += nx * sink * 14 * dt;
        t.vy += ny * sink * 14 * dt;
      }
    }
    // Toys against toys.
    for (let i = 0; i < toys.length; i++) for (let k = i + 1; k < toys.length; k++) {
      const a = toys[i], b = toys[k];
      if (a.born < 0.9 || b.born < 0.9 || a.over || b.over) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-3, sink = (a.r + b.r) * size * 0.92 - d;
      if (sink <= 0) continue;
      const nx = dx / d, ny = dy / d, wa = a === held ? 0 : b === held ? 1 : 0.5;
      a.x -= nx * sink * wa * 0.5;
      a.y -= ny * sink * wa * 0.5;
      b.x += nx * sink * (1 - wa) * 0.5;
      b.y += ny * sink * (1 - wa) * 0.5;
      const into = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (into < 0) {
        a.vx += nx * into * wa * 1.6;
        a.vy += ny * into * wa * 1.6;
        b.vx -= nx * into * (1 - wa) * 1.6;
        b.vy -= ny * into * (1 - wa) * 1.6;
        a.spin.z += into * 0.35 * wa;
        b.spin.z -= into * 0.35 * (1 - wa);
      }
    }
  };

  return {
    group,
    place(spot: { x: number; y: number; w: number; h: number }, view: { w: number; h: number }, tall: boolean) {
      size = tall ? 0.7 : 0.86;
      edge.right = view.w / 2 - 0.4;
      edge.left = spot.x - spot.w / 2 + (tall ? 0.4 : 0.1);
      edge.y = view.h / 2 - 0.4;
      toys.forEach((t, i) => {
        const [x, y] = HOMES[tall ? 'tall' : 'wide'][i];
        t.home.set(spot.x + (x - 0.5) * spot.w, spot.y - (y - 0.5) * spot.h);
        if (t.born >= 0) return;
        t.x = spot.x;
        t.y = spot.y;
      });
    },
    hit(x: number, y: number) {
      return toys.findIndex((t) => t.born > 0.5 && Math.hypot(t.x - x, t.y - y) < t.r * size * 1.05);
    },
    hold(i: number) {
      held = toys[i] ?? null;
    },
    drop() {
      if (held) {
        held.spin.y += held.vx * 0.55;
        held.spin.x -= held.vy * 0.55;
      }
      held = null;
    },
    act: (i: number) => toys[i]?.act(),
    /** Every toy plays its trick and hops away from the badge. */
    cheer(from: { x: number; y: number }, force: number, tricks: boolean) {
      toys.forEach((t, i) => {
        const dx = t.x - from.x, dy = t.y - from.y, d = Math.hypot(dx, dy) || 1;
        t.vx += (dx / d) * force;
        t.vy += (dy / d) * force + force * 0.35;
        t.spin.y += (i % 2 ? -1 : 1) * force * 1.5;
        if (tricks) t.act();
      });
    },
    step(dt: number, hand: Parameters<typeof move>[1], badge: Parameters<typeof move>[2], bump: Parameters<typeof move>[3], still: boolean) {
      time += dt;
      toys.forEach((t, i) => {
        if (t.born < 0 && time > 0.25 + i * 0.09) {
          t.born = 0;
          const dx = t.home.x - t.x, dy = t.home.y - t.y;
          t.vx = dx * 3.4;
          t.vy = dy * 3.4;
          t.spin.set(2, i % 2 ? 9 : -9, 1);
        }
        if (t.born >= 0) t.born += dt;
        if (still) {
          t.born = 9;
          if (t === held) {
            t.x = hand.x;
            t.y = hand.y;
          } else {
            t.x = t.home.x;
            t.y = t.home.y;
          }
          t.turn.set(0, 0, 0);
          t.spin.set(0, 0, 0);
        }
      });
      if (!still) for (let i = 0; i < 2; i++) move(dt / 2, hand, badge, bump);
      for (const t of toys) {
        t.tick(dt, still);
        if (!still) for (const k of ['x', 'y', 'z'] as const) {
          // Springs back to the nearest full turn, so a hard flick tumbles all the way round.
          const goal = k === 'z' ? 0 : Math.round(t.turn[k] / TAU) * TAU;
          t.spin[k] = THREE.MathUtils.clamp(t.spin[k] + ((goal - t.turn[k]) * 11 - t.spin[k] * 1.9) * dt, -16, 16);
          t.turn[k] += t.spin[k] * dt;
        }
        const grow = t.born < 0 ? 0 : Math.min(1, t.born / 0.55);
        const pop = grow === 1 ? 1 : 1 + 2.7 * Math.pow(grow - 1, 3) + 1.7 * Math.pow(grow - 1, 2);
        t.g.visible = grow > 0;
        t.g.scale.setScalar(Math.max(0.001, pop * size * (t === held ? 1.08 : 1)));
        t.z = ease(t.z, t === held || t.over ? 1.5 : 0.35, 9, dt, still);
        t.g.position.set(t.x, t.y, t.z);
        const sway = still ? 0 : 1;
        t.g.rotation.set(
          t.rest[0] + t.turn.x + Math.sin(time * 0.7 + t.phase) * 0.16 * sway,
          t.rest[1] + t.turn.y + Math.sin(time * 0.5 + t.phase * 1.3) * 0.26 * sway,
          t.rest[2] + t.turn.z + Math.sin(time * 0.6 + t.phase * 0.7) * 0.08 * sway,
        );
      }
    },
  };
}
