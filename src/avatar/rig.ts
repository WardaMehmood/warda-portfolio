// The motion of the avatar: plain numbers, no three.js. Lengths are pixels of the
// 1088x1568 picture with x from its centre, y up from its bottom edge.

export type Mood = 'idle' | 'happy' | 'wave' | 'peek';

const { sin, cos, exp, max, min, PI, atan2, random } = Math;
const clamp = (v: number, a: number, b: number) => max(a, min(b, v));
const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

export const NECK = [-14, 1063, -10] as const;
export const JOINTS = 7;

// Rest joints of the four hair chains: [x, y] in picture pixels, y down.
const CHAINS: { z: number; at: [number, number][] }[] = [
  // long lock, inner and outer half
  { z: 60, at: [[632, 425], [622, 475], [622, 570], [620, 680], [592, 790], [588, 900], [632, 1003]] },
  { z: 45, at: [[704, 425], [712, 475], [728, 570], [722, 680], [708, 790], [682, 900], [638, 1003]] },
  // loose strand on the left, and the hair behind that cheek
  { z: 40, at: [[345, 318], [342, 350], [332, 400], [328, 450], [334, 500], [325, 540], [300, 575]] },
  { z: 20, at: [[410, 318], [412, 350], [415, 400], [418, 450], [415, 500], [400, 540], [380, 575]] },
];

/** A damped spring towards a target. */
class Spring {
  v = 0;
  x = 0;
  private hz: number;
  private damping: number;
  constructor(hz: number, damping: number) {
    this.hz = hz;
    this.damping = damping;
  }
  to(target: number, dt: number) {
    const w = this.hz * 2 * PI;
    this.v += (w * w * (target - this.x) - 2 * this.damping * w * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  }
  set(x: number) {
    this.x = x;
    this.v = 0;
  }
}

export class Rig {
  // what the shader reads
  readonly head = { yaw: 0, pitch: 0, roll: 0 };
  readonly pose = { bend: 0, twist: 0, squash: 0, hop: 0, breath: 0, rise: 0 };
  readonly gaze = { x: 0, y: 0 };
  blink = 0;
  sway = 0;
  /** x, y, angle for every joint of every chain */
  readonly bones = new Float32Array(CHAINS.length * JOINTS * 3);

  private t = 0;
  private moodAt = 0;
  private mood: Mood = 'idle';
  private hopAt = -9;
  private hopSize = 1;
  readonly joints = new Float32Array(CHAINS.length * JOINTS * 2);
  private tmp = new Float32Array(3);
  private yaw = new Spring(0.95, 0.62);
  private pitch = new Spring(1.1, 0.68);
  private roll = new Spring(0.9, 0.5);
  private bend = new Spring(0.7, 0.6);
  private twist = new Spring(0.65, 0.75);
  private squash = new Spring(3.1, 0.34);
  private rise = new Spring(1.5, 0.8);
  private late = { x: 0, y: 0 };
  private glance = { x: 0, y: 0, until: 0, head: 0 };
  private nextBlink = 1.2;
  private blinkAt = -9;
  private again = false;

  constructor() {
    CHAINS.forEach((c, k) =>
      c.at.forEach(([x, y], i) => {
        const o = (k * JOINTS + i) * 2;
        this.joints[o] = x - 544;
        this.joints[o + 1] = 1568 - y;
      }),
    );
    this.settle();
  }

  setMood(mood: Mood) {
    this.mood = mood;
    this.moodAt = this.t;
    if (mood === 'happy') this.hop(1);
    if (mood === 'wave') this.hop(0.4);
    if (mood === 'peek') this.rise.set(-1568);
  }

  hop(size: number) {
    if (this.t - this.hopAt < 0.7) return;
    this.hopAt = this.t;
    this.hopSize = size;
  }

  /** The picture exactly as drawn. */
  settle() {
    for (const s of [this.yaw, this.pitch, this.roll, this.bend, this.twist, this.squash, this.rise]) s.set(0);
    Object.assign(this.head, { yaw: 0, pitch: 0, roll: 0 });
    Object.assign(this.pose, { bend: 0, twist: 0, squash: 0, hop: 0, breath: 0, rise: 0 });
    this.gaze.x = this.gaze.y = this.blink = this.sway = 0;
    for (let j = 0; j < this.joints.length / 2; j++) {
      this.bones[j * 3] = this.joints[j * 2];
      this.bones[j * 3 + 1] = this.joints[j * 2 + 1];
      this.bones[j * 3 + 2] = 0;
    }
  }

  /** lookX and lookY are -1..1 from the face towards the pointer, or null to look around freely. */
  update(delta: number, look: { x: number; y: number } | null) {
    if (!(delta > 0)) return;
    const n = clamp(Math.ceil(delta * 90), 1, 6);
    const dt = min(delta, 0.066) / n;
    for (let i = 0; i < n; i++) this.advance(dt, look);
  }

  private advance(dt: number, look: { x: number; y: number } | null) {
    const t = (this.t += dt);
    const m = t - this.moodAt;
    const { glance, pose, head, gaze, late } = this;

    // --- where to look
    if (t > glance.until) {
      const away = !look && random() < 0.6;
      glance.x = away ? (random() * 2 - 1) * 0.9 : (random() - 0.5) * (look ? 0.16 : 0.1);
      glance.y = away ? (random() - 0.4) * 0.8 : (random() - 0.5) * 0.12;
      glance.head = away ? 0.55 : 0.2;
      glance.until = t + (away ? 0.7 + random() * 1.1 : 1 + random() * 2);
    }
    let ex = glance.x + (look ? look.x : 0);
    let ey = glance.y + (look ? look.y : 0);
    let hx = look ? look.x : glance.x * glance.head;
    let hy = look ? look.y : glance.y * glance.head;

    // --- moods
    let tilt = 0;
    let lean = 0;
    let rise = 0;
    let nod = 0;
    if (this.mood === 'happy') {
      const c = m % 3.8;
      if (c > 0.85 && c < 0.9) this.hop(0.62);
      if (m > 3.8 && c < 0.05) this.hop(0.85);
      const e = step(0, 0.2, c) * step(3.4, 2, c);
      tilt = 0.075 * sin(c * 4.1 + 0.4) * e + 0.03;
      lean = 0.035 * sin(c * 4.1 - 0.5) * e;
      nod = 0.05 * e;
    } else if (this.mood === 'wave') {
      const c = m % 5.5;
      if (m > 5 && c < 0.05) this.hop(0.4);
      const e = step(0, 0.35, c) * step(3.1, 2.3, c);
      tilt = (0.04 + 0.12 * sin(c * 5.4)) * e;
      lean = (0.015 + 0.055 * sin(c * 5.4 - 0.7)) * e;
      nod = 0.07 * sin(clamp(c / 0.9, 0, 1) * PI);
    } else if (this.mood === 'peek' && m < 2.6) {
      rise = -1235;
      hx = ex = m < 0.65 ? 0 : m < 1.2 ? -1 : m < 1.8 ? 1 : 0;
      hx *= 0.45;
      hy = ey = 0;
      if (m > 2.25) rise = 0;
      if (m > 1.95 && this.blinkAt < this.moodAt + 1.9) this.blinkAt = t;
    }

    // --- hop: crouch, fly, land
    const h = t - this.hopAt;
    const size = this.hopSize;
    const air = 0.34 + 0.1 * size;
    let squash = 0;
    pose.hop = 0;
    if (h < 0.17) squash = 0.055 * size;
    else if (h < 0.17 + air) {
      pose.hop = 64 * size * sin(((h - 0.17) / air) * PI);
      squash = -0.022 * size;
    } else if (h < 0.17 + air + 0.09) squash = 0.06 * size;
    pose.squash = this.squash.to(squash, dt);
    pose.rise = min(0, this.rise.to(rise, dt));

    // --- eyes first, then the head, then the shoulders
    const eye = 1 - exp(-26 * dt);
    gaze.x += (clamp(ex, -1, 1) - gaze.x) * eye;
    gaze.y += (clamp(ey, -1, 1) - gaze.y) * eye;
    const lag = 1 - exp(-7 * dt);
    late.x += (clamp(hx, -1, 1) - late.x) * lag;
    late.y += (clamp(hy, -1, 1) - late.y) * lag;
    head.yaw = this.yaw.to(late.x * 0.22 + 0.018 * sin(t * 0.53), dt);
    head.pitch = this.pitch.to(-late.y * 0.12 + nod + 0.014 * sin(t * 0.71 + 1), dt);
    head.roll = this.roll.to(tilt - late.x * 0.045 + 0.02 * sin(t * 0.43 + 2), dt);
    head.pitch = clamp(head.pitch, -0.14, 0.15);
    head.roll = clamp(head.roll, -0.16, 0.16);
    pose.twist = this.twist.to(late.x * 0.1, dt);
    pose.bend = this.bend.to(lean + late.x * 0.03 + 0.016 * sin(t * 0.62), dt);
    pose.breath = sin(t * 1.75) * 0.5 + 0.5;

    // --- shawl
    this.sway = 5 * sin(t * 1.05) + 2.5 * sin(t * 1.9 + 1) - this.bend.v * 60;

    // --- blinking
    if (t > this.nextBlink) {
      this.blinkAt = t;
      const twice = !this.again && random() < 0.2;
      this.nextBlink = t + (twice ? 0.26 : 1.7 + random() * 3.4);
      this.again = twice;
    }
    const b = t - this.blinkAt;
    const shut = b < 0.075 ? b / 0.075 : b < 0.11 ? 1 : max(0, 1 - (b - 0.11) / 0.15);
    this.blink = step(0, 1, shut);

    this.hair();
  }

  /** Where a point of the head ends up, before the body moves it. */
  private turned(x: number, y: number, z: number) {
    const { yaw, pitch, roll } = this.head;
    let a = x - NECK[0];
    let b = y - NECK[1];
    let c = z - NECK[2];
    const a1 = a * cos(yaw) + c * sin(yaw);
    c = -a * sin(yaw) + c * cos(yaw);
    const b1 = b * cos(pitch) - c * sin(pitch);
    a = a1 * cos(roll) + b1 * sin(roll);
    b = -a1 * sin(roll) + b1 * cos(roll);
    this.tmp[0] = a + NECK[0] + yaw * 30;
    this.tmp[1] = b + NECK[1];
  }

  /**
   * The hair does not swing. Its upper part goes with the head and its ends rest
   * on the shoulders, so a lock only bends as far as the head has turned.
   */
  private hair() {
    const { joints: rest, bones, tmp } = this;
    CHAINS.forEach(({ z }, k) => {
      const o = k * JOINTS;
      let before = 0;
      for (let i = 0; i < JOINTS; i++) {
        const j = o + i;
        const x = rest[j * 2];
        const y = rest[j * 2 + 1];
        this.turned(x, y, z);
        const free = step(0.2, 1, i / (JOINTS - 1));
        bones[j * 3] = tmp[0] + (x - tmp[0]) * free;
        bones[j * 3 + 1] = tmp[1] + (y - tmp[1]) * free;
        if (i === 0) continue;
        // a joint turns by the average of the pieces on either side
        const angle =
          atan2(bones[j * 3 + 1] - bones[j * 3 - 2], bones[j * 3] - bones[j * 3 - 3]) - atan2(y - rest[j * 2 - 1], x - rest[j * 2 - 2]);
        const small = atan2(sin(angle), cos(angle));
        bones[j * 3 - 1] = i === 1 ? small : (before + small) / 2;
        bones[j * 3 + 2] = small;
        before = small;
      }
    });
  }
}
