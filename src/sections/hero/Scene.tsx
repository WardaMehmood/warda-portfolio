import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { reducedMotion } from '../../lib/SectionCanvas';
import { Avatar, type Mood } from '../../avatar/Avatar';
import flatUrl from './avatar-flat.webp';
import { DISTANCE, HEIGHT, now, PICTURE, ridges, START, tones, type Layout, type Stage } from './stage';

const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** World units per section height at a depth. */
const span = (z: number) => (HEIGHT * (DISTANCE - z)) / DISTANCE;

// depth of the ridge, how thick the hill is, and its colour, from front to back
const ROWS = [
  { z: 1.5, thick: 1.5, color: '#0f5a4c' },
  { z: -1.7, thick: 1.7, color: '#1f9a80' },
  { z: -4.2, thick: 1.6, color: '#f0a02c' },
  { z: -6.8, thick: 1.6, color: '#b92c14' },
];
const BASE = 0.12; // share of the height that a hill reaches below the edge of the section

/** A point on a hill. turn: 0 at the front foot, 1 on the ridge. */
function onHill(row: number, x: number, turn: number, l: Layout, out: THREE.Vector3) {
  const { z, thick } = ROWS[row];
  const a = (turn * Math.PI) / 2;
  const tall = ridges[row](x, l.narrow) + BASE;
  return out.set((x - 0.5) * (l.w / l.h) * span(z), (tall * Math.sin(a) - BASE - 0.5) * span(z), z + thick * Math.cos(a));
}

function hill(row: number, l: Layout) {
  const rnd = random(31 + row * 7);
  const wide = (l.w / l.h) * span(ROWS[row].z) * 1.2;
  const nx = Math.max(10, Math.round(wide / 0.52));
  const ny = 9;
  const p = new THREE.Vector3();
  const pos: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const inside = j > 0 && j < ny - 1;
      const x = -0.1 + (1.2 * (i + (inside ? (rnd() - 0.5) * 0.7 : 0))) / nx;
      onHill(row, x, ((j + (inside ? (rnd() - 0.5) * 0.5 : 0)) / ny) * 1.25, l, p);
      pos.push(p.x, p.y, p.z);
      if (i < nx && j < ny) {
        const a = j * (nx + 1) + i;
        const b = a + nx + 1;
        if ((i + j) % 2) index.push(a, a + 1, b, a + 1, b + 1, b);
        else index.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function Hills({ stage, layout }: { stage: Stage; layout: Layout }) {
  const hills = useMemo(() => ROWS.map((_, i) => hill(i, layout)), [layout]);
  useEffect(() => () => hills.forEach((g) => g.dispose()), [hills]);
  const far = useRef<THREE.MeshStandardMaterial>(null!);
  useFrame(() => void tones.far(stage.sun, far.current.color));
  return hills.map((g, i) => (
    <mesh key={i} geometry={g} castShadow={i < 3} receiveShadow>
      <meshStandardMaterial ref={i === 3 ? far : undefined} color={ROWS[i].color} roughness={0.95} flatShading />
    </mesh>
  ));
}

// row, x, turn, size, round top?, colour
type Tree = [number, number, number, number, boolean, string];
const TREES: Tree[] = [
  [0, 0.52, 0.9, 0.5, true, '#1c8c77'], [0, 0.545, 0.82, 0.34, true, '#ffb52e'], [0, 0.87, 0.9, 0.85, false, '#1c8c77'], [0, 0.925, 0.84, 1.1, true, '#1c8c77'], [0, 0.02, 0.86, 1.0, false, '#1c8c77'],
  [1, 0.015, 0.92, 1.15, true, '#0f6b57'], [1, 0.055, 0.8, 0.85, false, '#0d5a4b'], [1, 0.105, 0.86, 0.7, true, '#ffb52e'],
  [1, 0.56, 0.95, 0.8, false, '#0f6b57'], [1, 0.6, 0.86, 1.1, true, '#0d5a4b'], [1, 0.645, 0.95, 0.65, true, '#ffb52e'],
  [1, 0.86, 0.9, 1.0, false, '#0d5a4b'], [1, 0.905, 0.95, 1.25, true, '#0f6b57'], [1, 0.95, 0.84, 0.8, true, '#e8542a'], [1, 0.985, 0.93, 1.05, false, '#0f6b57'],
  [2, 0.45, 0.97, 0.8, false, '#1c8c77'], [2, 0.485, 0.95, 0.6, true, '#1c8c77'], [2, 0.75, 0.97, 0.85, true, '#1c8c77'], [2, 0.79, 0.95, 0.65, false, '#0f6b57'],
];

function Trees({ layout }: { layout: Layout }) {
  const list = useMemo(() => TREES.filter((t) => !layout.narrow || (t[0] === 1 && (t[1] < 0.1 || t[1] > 0.9)) || t[0] === 2), [layout]);
  const trunk = useRef<THREE.InstancedMesh>(null!);
  const cone = useRef<THREE.InstancedMesh>(null!);
  const ball = useRef<THREE.InstancedMesh>(null!);
  const cones = useMemo(() => list.filter((t) => !t[4]), [list]);
  const balls = useMemo(() => list.filter((t) => t[4]), [list]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const c = new THREE.Color();
    const put = (mesh: THREE.InstancedMesh, i: number, t: Tree, up: number, grow: number) => {
      const size = t[3] * (layout.narrow ? 0.85 : 1);
      onHill(t[0], t[1], t[2], layout, p);
      p.y += up * size - 0.05;
      m.compose(p, q.setFromEuler(new THREE.Euler(0, i * 1.7, 0)), s.setScalar(size * grow));
      mesh.setMatrixAt(i, m);
    };
    list.forEach((t, i) => put(trunk.current, i, t, 0.22, 1));
    cones.forEach((t, i) => {
      put(cone.current, i * 2, t, 0.75, 1);
      put(cone.current, i * 2 + 1, t, 1.15, 0.74);
      cone.current.setColorAt(i * 2, c.set(t[5]));
      cone.current.setColorAt(i * 2 + 1, c);
    });
    balls.forEach((t, i) => {
      put(ball.current, i, t, 0.82, 1);
      ball.current.setColorAt(i, c.set(t[5]));
    });
    for (const r of [trunk, cone, ball]) {
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
      r.current.computeBoundingSphere();
    }
  }, [list, cones, balls, layout]);
  return (
    <group key={list.length}>
      <instancedMesh ref={trunk} args={[undefined, undefined, list.length]} castShadow>
        <cylinderGeometry args={[0.055, 0.08, 0.5, 7]} />
        <meshStandardMaterial color="#7a3b22" flatShading />
      </instancedMesh>
      <instancedMesh ref={cone} args={[undefined, undefined, cones.length * 2]} castShadow receiveShadow>
        <coneGeometry args={[0.38, 0.8, 7]} />
        <meshStandardMaterial flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={ball} args={[undefined, undefined, balls.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.46, 1]} />
        <meshStandardMaterial flatShading roughness={0.9} />
      </instancedMesh>
    </group>
  );
}

const PUFFS = [[0, 0, 0.55], [0.62, -0.1, 0.42], [-0.6, -0.12, 0.4], [0.27, 0.27, 0.4], [1.1, -0.24, 0.26], [-1.05, -0.25, 0.25]];
// x and y as shares of the section, depth, size
const CLOUDS = [[0.045, 0.4, -3, 0.95], [0.975, 0.63, -5, 0.85]];
const CLOUDS_NARROW = [[0.02, 0.63, -3, 0.62], [0.97, 0.56, -3, 0.55]];

function Clouds({ stage, layout }: { stage: Stage; layout: Layout }) {
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1, 3), []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff0d2', emissive: '#ffd9a6', emissiveIntensity: 0.28, roughness: 1 }), []);
  const groups = useRef<(THREE.InstancedMesh | null)[]>([]);
  const spots = layout.narrow ? CLOUDS_NARROW : CLOUDS;
  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    groups.current.forEach((g) => {
      if (!g) return;
      PUFFS.forEach(([x, y, r], i) => g.setMatrixAt(i, m.makeScale(r, r, r * 0.7).setPosition(x, y, 0)));
      g.instanceMatrix.needsUpdate = true;
    });
  }, [spots]);
  useFrame(() => {
    const t = reducedMotion ? 0 : now();
    spots.forEach(([x, y, z, s], i) => {
      const g = groups.current[i];
      if (!g) return;
      g.position.set((x - 0.5) * (layout.w / layout.h) * span(z) + Math.sin(t * 0.22 + i * 2) * 0.3 + (stage.sun - START) * (i ? -1.2 : 1.6), (0.5 - y) * span(z) + Math.sin(t * 0.5 + i) * 0.05, z);
      g.scale.setScalar(s);
    });
  });
  return spots.map((_, i) => <instancedMesh key={i} ref={(g) => void (groups.current[i] = g)} args={[geometry, material, PUFFS.length]} frustumCulled={false} />);
}

/** Small chunky pieces that jump out when Warda is tapped. */
function Pieces({ stage, layout }: { stage: Stage; layout: Layout }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const bits = useMemo(() => {
    const rnd = random(77);
    return Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 1.5 - Math.PI * 0.25;
      return { vx: Math.cos(a) * (2.4 + rnd() * 1.4), vy: Math.sin(a) * 2.4 + 2.2 + rnd(), size: 0.09 + rnd() * 0.1, spin: rnd() * 9 };
    });
  }, []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    const colors = ['#fff0d2', '#1c8c77', '#ffb52e', '#2b3fd6'];
    bits.forEach((_, i) => mesh.current.setColorAt(i, c.set(colors[i % 4])));
  }, [bits]);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => {
    const t = (now() - stage.tapAt) / 1.25;
    mesh.current.visible = t < 1 && !reducedMotion;
    if (!mesh.current.visible) return;
    const unit = (layout.scale * HEIGHT) / layout.h;
    const x = ((layout.ax - layout.w / 2) / layout.h) * HEIGHT;
    const y = (0.5 - layout.crest / layout.h) * HEIGHT + (layout.foot - 260) * unit;
    const k = layout.narrow ? 0.62 : 1;
    bits.forEach((b, i) => {
      tmp.position.set(x + b.vx * k * t * 1.5, y + (b.vy * t * 1.5 - 5 * t * t) * k, -0.6);
      tmp.rotation.set(b.spin * t, b.spin * t * 1.3, 0);
      tmp.scale.setScalar(b.size * k * Math.min(1, t * 8) * Math.min(1, (1 - t) * 4));
      tmp.updateMatrix();
      mesh.current.setMatrixAt(i, tmp.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, bits.length]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial flatShading />
    </instancedMesh>
  );
}

function Light({ stage, layout }: { stage: Stage; layout: Layout }) {
  const sun = useRef<THREE.DirectionalLight>(null!);
  const fill = useRef<THREE.HemisphereLight>(null!);
  const camera = useThree((s) => s.camera);
  useFrame((_, dt) => {
    const t = stage.sun;
    const high = Math.sin(Math.PI * t);
    sun.current.position.set((t - 0.5) * 24, 4 + high * 9, 9);
    tones.light(t, sun.current.color);
    sun.current.intensity = 1.9 + high * 1.1;
    tones.fill(t, fill.current.color);
    fill.current.intensity = 2 - high * 0.2;
    const active = !reducedMotion && now() - stage.look.at < 3;
    const k = 1 - Math.exp(-2.5 * Math.min(dt, 0.05));
    camera.position.x += ((active ? stage.look.x / layout.w - 0.5 : 0) * 0.9 - camera.position.x) * k;
    // a little higher as the sun goes down: near and far hills part
    camera.position.y = (t - START) * 1.1;
    camera.lookAt(0, 0, 0);
  });
  return (
    <>
      <hemisphereLight ref={fill} groundColor="#7a4a2c" />
      <directionalLight ref={sun} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.05} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-10, 10, 7, -8, 1, 40]} />
      </directionalLight>
    </>
  );
}

/** Says when the scene with the avatar is really on screen, and when it is not any more. */
function Report({ onDrawn }: { onDrawn: (on: boolean) => void }) {
  const frames = useRef(0);
  const canvas = useThree((s) => s.gl.domElement);
  useFrame(() => {
    if (frames.current < 3 && ++frames.current === 3) onDrawn(true);
  });
  useEffect(() => {
    frames.current = 0;
    const lost = () => onDrawn(false);
    const back = () => void (frames.current = 0);
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', back);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', back);
      onDrawn(false);
    };
  }, [canvas, onDrawn]);
  return null;
}

/** If the moving avatar cannot load, the scene keeps going with the plain picture. */
class Fallback extends Component<{ instead: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.instead : this.props.children;
  }
}

function FlatFigure({ size }: { size: number }) {
  const map = useLoader(THREE.TextureLoader, flatUrl);
  map.colorSpace = THREE.SRGBColorSpace;
  return (
    <mesh position={[0, size / 2, 0]} renderOrder={10}>
      <planeGeometry args={[(size * 1088) / PICTURE, size]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} />
    </mesh>
  );
}

/** Puts the avatar behind the front hill, in the light of the hour. */
function Standing({ stage, layout, mood }: { stage: Stage; layout: Layout; mood: Mood }) {
  const unit = (layout.scale * HEIGHT) / layout.h;
  const color = useMemo(() => new THREE.Color(), []);
  const [hour, setHour] = useState(() => Math.round(stage.sun * 20));
  const tint = `#${tones.avatar(hour / 20, color).getHexString()}`;
  const light = useMemo(() => ({ color: tint, intensity: 1 }), [tint]);
  useFrame(() => {
    const next = Math.round(stage.sun * 20);
    if (next !== hour) setHour(next);
  });
  const x = ((layout.ax + 14 * layout.scale - layout.w / 2) / layout.h) * HEIGHT;
  const y = (0.5 - layout.crest / layout.h) * HEIGHT - (PICTURE - layout.foot) * unit;
  return (
    <group position={[x, y, 0]}>
      <Fallback instead={<FlatFigure size={PICTURE * unit} />}>
        <Avatar mood={mood} still={reducedMotion} light={light} scale={PICTURE * unit} />
      </Fallback>
      {/* an unseen body, so that Warda has a shadow on the hills */}
      <mesh position={[0, 500 * unit, -60 * unit]} scale={[400 * unit, 700 * unit, 90 * unit]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

export function Scene({ stage, layout, mood, onDrawn }: { stage: Stage; layout: Layout; mood: Mood; onDrawn: (on: boolean) => void }) {
  return (
    <>
      <Light stage={stage} layout={layout} />
      <Hills stage={stage} layout={layout} />
      <Trees layout={layout} />
      <Clouds stage={stage} layout={layout} />
      <Pieces stage={stage} layout={layout} />
      <Suspense fallback={null}>
        <Standing stage={stage} layout={layout} mood={mood} />
        <Report onDrawn={onDrawn} />
      </Suspense>
    </>
  );
}
