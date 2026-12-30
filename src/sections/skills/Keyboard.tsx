import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import {
  BufferAttribute, CanvasTexture, CatmullRomCurve3, Group, MathUtils, MeshBasicMaterial, MeshStandardMaterial,
  PerspectiveCamera, PlaneGeometry, SRGBColorSpace, TubeGeometry, Vector3, type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { reducedMotion } from '../../lib/SectionCanvas';
import { PALETTE, symbol, type Layout, type Placed } from './keys';

export type KeyboardApi = { press: (key: number) => void; wave: (group: number | null) => void };
type Props = {
  layout: Layout;
  headroom: number; // pixels at the top of the canvas kept free for keys falling in
  api: RefObject<KeyboardApi | null>;
  arrived: boolean;
  group: number | null;
  onPress: (key: number) => void;
  onReady: (ready: boolean) => void;
};

const GAP = 0.13;
const HEIGHT = 0.62;
const TRAVEL = 0.36;
const LIFT = 0.24;
const inset = (l: Layout) => (l.compact ? 0.075 : 0.12);
const noRaycast = () => null;

/** A rounded block that narrows towards the top, like a real keycap. */
function capGeometry(w: number, d: number, narrowBy: number) {
  const g = new RoundedBoxGeometry(w, HEIGHT, d, 5, 0.13);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) / HEIGHT + 0.5) * narrowBy;
    p.setX(i, p.getX(i) * (1 - (2 * t) / w));
    p.setZ(i, p.getZ(i) * (1 - (2 * t) / d));
    v.fromBufferAttribute(n as BufferAttribute, i);
    v.y += (narrowBy / HEIGHT) * Math.hypot(v.x, v.z);
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}

const picture = (name: string, colour: string, size: number) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${colour}">${symbol(name)}</svg>`)}`;
  });

/** All the lettering in one texture, laid out like the keyboard itself. */
async function drawLegends(layout: Layout) {
  const unit = layout.compact ? 330 : 250;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(layout.width * unit);
  canvas.height = Math.ceil(layout.depth * unit);
  const c = canvas.getContext('2d')!;
  const text = (layout.compact ? 0.235 : 0.28) * unit;
  const icon = (layout.compact ? 0.3 : 0.42) * unit;
  const font = (px: number) => `700 ${px}px Figtree, system-ui, sans-serif`;
  await document.fonts.load(font(40)).catch(() => []);
  const icons = await Promise.all(layout.placed.map((p) => picture(p.name, PALETTE[p.tone].ink, Math.round(icon))));
  c.textBaseline = 'alphabetic';
  layout.placed.forEach((p, i) => {
    const w = (p.w - GAP - 2 * inset(layout)) * unit;
    const d = (layout.pitch - GAP - 2 * inset(layout)) * unit;
    c.save();
    c.translate((p.x + layout.width / 2) * unit - w / 2, (p.z + layout.depth / 2) * unit - d / 2);
    c.fillStyle = PALETTE[p.tone].ink;
    c.font = font(text);
    if (layout.compact) {
      const gap = 0.075 * unit;
      const pad = 0.1 * unit;
      const fit = Math.min(1, (w - pad * 2.1) / (icon + gap + c.measureText(p.name).width));
      c.translate(pad, d / 2);
      c.scale(fit, fit);
      c.drawImage(icons[i], 0, -icon / 2);
      c.fillText(p.name, icon + gap, text * 0.35);
    } else {
      const pad = 0.13 * unit;
      const fit = Math.min(1, (w - pad * 1.8) / c.measureText(p.name).width);
      c.drawImage(icons[i], pad, 0.13 * unit);
      c.font = font(text * fit);
      c.fillText(p.name, pad, d - 0.17 * unit);
    }
    c.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** A flat rectangle showing one key's part of the lettering texture. */
function legendGeometry(p: Placed, l: Layout) {
  const w = p.w - GAP - 2 * inset(l);
  const d = l.pitch - GAP - 2 * inset(l);
  const g = new PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  const u = (p.x + l.width / 2) / l.width;
  const v = 1 - (p.z + l.depth / 2) / l.depth;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u + ((uv.getX(i) - 0.5) * w) / l.width, v + ((uv.getY(i) - 0.5) * d) / l.depth);
  return g;
}

type Motion = { y: number; v: number; wait: number; jump: number; held: number; falling: boolean };

export function Keyboard({ layout, headroom, api, arrived, group, onPress, onReady }: Props) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const board = useRef<Group>(null);
  const caps = useRef<(Group | null)[]>([]);
  const hovered = useRef<number | null>(null);
  const [legends, setLegends] = useState<CanvasTexture | null>(null);

  const motion = useRef<Motion[]>([]);
  const base = useRef({ y: 0, v: 0 });
  const placed = useRef(false);

  const parts = useMemo(() => {
    const shared = new Map<string, BufferGeometry>();
    const capOf = (w: number) => {
      const id = w.toFixed(2);
      if (!shared.has(id)) shared.set(id, capGeometry(w - GAP, layout.pitch - GAP, inset(layout)));
      return shared.get(id)!;
    };
    const edge = layout.compact ? 0.3 : 0.56;
    const half = layout.depth / 2;
    const cable = new CatmullRomCurve3([
      new Vector3(layout.width * 0.36, -0.2, -half), new Vector3(layout.width * 0.375, -0.4, -half - 0.8), new Vector3(layout.width * 0.46, -0.83, -half - 1.1),
      new Vector3(layout.width * 0.62, -0.83, -half + 0.2), new Vector3(layout.width * 0.78, -0.83, -half + 0.6), new Vector3(layout.width * 1.5, -0.83, -half - 1.2),
    ]);
    return {
      caps: layout.placed.map((p) => capOf(p.w)),
      legends: layout.placed.map((p) => legendGeometry(p, layout)),
      deck: new RoundedBoxGeometry(layout.width + edge, 0.6, layout.depth + edge, 6, 0.22),
      cable: new TubeGeometry(cable, 90, 0.1, 10),
      colours: PALETTE.map((c) => new MeshStandardMaterial({ color: c.cap, roughness: 0.48 })),
      ink: new MeshStandardMaterial({ color: '#1c1a22', roughness: 0.6 }),
    };
  }, [layout]);
  useEffect(
    () => () => {
      [...new Set(parts.caps), ...parts.legends, parts.deck, parts.cable, ...parts.colours, parts.ink].forEach((x) => x.dispose());
    },
    [parts],
  );

  const letters = useMemo(
    () => legends && new MeshBasicMaterial({ map: legends, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    [legends],
  );
  useEffect(() => () => void letters?.dispose(), [letters]);

  useEffect(() => {
    let live = true;
    let texture: CanvasTexture | null = null;
    drawLegends(layout).then((t) => {
      if (!live) return t.dispose();
      texture = t;
      setLegends(t);
      onReady(true);
    }, () => undefined); // without lettering the flat keyboard simply stays
    const lost = () => onReady(false);
    const back = () => texture && onReady(true);
    const el = gl.domElement;
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', back);
    return () => {
      live = false;
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', back);
      onReady(false);
      texture?.dispose();
    };
  }, [layout, gl, onReady]);

  // Keys wait out of sight for the section to arrive. If it already has, they are simply in place.
  useLayoutEffect(() => {
    placed.current = arrived;
    motion.current = layout.placed.map(() => ({ y: 0, v: 0, wait: 0, jump: -1, held: 0, falling: false }));
  }, [layout]);

  useEffect(() => {
    if (!arrived || placed.current) return;
    placed.current = true;
    layout.placed.forEach((p, i) => Object.assign(motion.current[i], { y: 7, v: 0, falling: true, wait: p.row * (layout.compact ? 0.09 : 0.17) + p.col * 0.045 }));
  }, [arrived, layout]);

  useEffect(() => {
    api.current = {
      press: (key) => {
        const i = layout.placed.findIndex((p) => p.key === key);
        const m = motion.current[i];
        if (!m) return;
        m.held = 0.1;
        base.current.v -= 0.9;
      },
      wave: (g) => {
        if (reducedMotion) return;
        let n = 0;
        layout.placed.forEach((p, i) => {
          if (g === null) motion.current[i].jump = (p.x + layout.width / 2) * (layout.compact ? 0.05 : 0.045) + p.row * 0.06;
          else if (p.tone === g) motion.current[i].jump = n++ * 0.075;
        });
      },
    };
    return () => {
      api.current = null;
    };
  }, [api, layout]);

  // Move the camera back until the whole keyboard fits the space it has.
  useLayoutEffect(() => {
    const slope = MathUtils.degToRad(layout.compact ? 70 : 60);
    const reach = layout.compact ? 0.955 : Math.min(0.94, 1270 / size.width);
    const corner = new Vector3();
    const edge = layout.compact ? 0.15 : 0.28;
    const top = 1 - (2 * headroom) / size.height;
    const middle = (top - 1) / 2;
    let near = 8;
    let far = 120;
    let aim = 0;
    camera.aspect = size.width / size.height;
    camera.updateProjectionMatrix();
    const measure = (d: number) => {
      let low = 9;
      let high = -9;
      let side = 0;
      camera.position.set(0, Math.sin(slope) * d, aim + Math.cos(slope) * d);
      camera.lookAt(0, 0, aim);
      camera.updateMatrixWorld();
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [-0.6, HEIGHT]) {
        corner.set(x * (layout.width / 2 + edge), y, z * (layout.depth / 2 + edge)).project(camera);
        low = Math.min(low, corner.y);
        high = Math.max(high, corner.y);
        side = Math.max(side, Math.abs(corner.x));
      }
      return { low, high, side };
    };
    for (let i = 0; i < 26; i++) {
      const d = (near + far) / 2;
      const { low, high, side } = measure(d);
      aim -= (((low + high) / 2 - middle) * d * Math.tan(MathUtils.degToRad(camera.fov / 2))) / Math.sin(slope);
      if (side > reach || high - low > 0.93 * (top + 1)) near = d;
      else far = d;
    }
    measure(far);
  }, [camera, layout, size, headroom]);

  useEffect(() => () => void (document.body.style.cursor = ''), []);

  useFrame(({ pointer }, delta) => {
    const dt = Math.min(delta, 0.04);
    motion.current.forEach((m, i) => {
      const cap = caps.current[i];
      if (!cap) return;
      const p = layout.placed[i];
      cap.visible = placed.current && !(m.falling && m.wait > 0);
      if (m.falling) {
        m.wait -= dt;
        if (m.wait > 0) return;
        m.v -= 34 * dt;
        m.y += m.v * dt;
        if (m.y < -0.1) {
          m.falling = false;
          m.y = -0.1;
          m.v *= 0.28;
          base.current.v -= 0.22;
        }
      } else {
        if (m.jump >= 0) {
          m.jump -= dt;
          if (m.jump < 0) m.v = 8.5;
        }
        m.held -= dt;
        const lifted = (group === p.tone ? LIFT : 0) + (hovered.current === i ? 0.11 : 0);
        const goal = m.held > 0 ? -TRAVEL : lifted;
        if (reducedMotion) m.y = goal;
        else {
          // Small fixed steps keep the spring steady on slow frames.
          for (let s = 0; s < 4; s++) {
            m.v += ((goal - m.y) * (m.held > 0 ? 2600 : 420) - m.v * (m.held > 0 ? 70 : 17)) * (dt / 4);
            m.y += m.v * (dt / 4);
            if (m.y < -TRAVEL) {
              m.y = -TRAVEL;
              m.v = 0;
            }
          }
        }
      }
      cap.position.y = HEIGHT / 2 + m.y;
    });

    if (reducedMotion || !board.current) return;
    const b = base.current;
    b.v += (-b.y * 160 - b.v * 15) * dt;
    b.y += b.v * dt;
    board.current.position.y = b.y;
    if (layout.compact) return;
    board.current.rotation.y = MathUtils.damp(board.current.rotation.y, pointer.x * 0.026, 4, dt);
    board.current.rotation.x = MathUtils.damp(board.current.rotation.x, -pointer.y * 0.02, 4, dt);
  });

  const over = (e: ThreeEvent<PointerEvent>, i: number) => {
    e.stopPropagation();
    if (e.pointerType !== 'mouse') return;
    hovered.current = i;
    document.body.style.cursor = 'pointer';
  };
  const out = (i: number) => {
    if (hovered.current !== i) return;
    hovered.current = null;
    document.body.style.cursor = '';
  };

  return (
    <>
      <hemisphereLight args={['#ffffff', '#8f9bff', 1.5]} />
      <directionalLight
        position={[-5, 13, 5]}
        intensity={1.75}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={5}
        shadow-normalBias={0.03}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.95} receiveShadow raycast={noRaycast}>
        <planeGeometry args={[60, 40]} />
        <shadowMaterial color="#0a1160" opacity={0.42} />
      </mesh>
      <group ref={board}>
        <mesh geometry={parts.deck} material={parts.ink} position-y={-0.3} castShadow receiveShadow raycast={noRaycast} />
        {!layout.compact && <mesh geometry={parts.cable} material={parts.colours[0]} castShadow raycast={noRaycast} />}
        {letters && layout.placed.map((p, i) => (
          <group key={p.key} ref={(g) => void (caps.current[i] = g)} position={[p.x, HEIGHT / 2, p.z]} visible={false}>
            <mesh
              geometry={parts.caps[i]}
              material={parts.colours[p.tone]}
              castShadow
              receiveShadow
              onPointerOver={(e) => over(e, i)}
              onPointerOut={() => out(i)}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.pointerType === 'mouse' && e.button === 0) onPress(p.key);
              }}
              onClick={(e) => {
                // A finger may be starting a scroll, so touch waits for a real tap.
                e.stopPropagation();
                if ((e.nativeEvent as PointerEvent).pointerType !== 'mouse' && e.delta < 12) onPress(p.key);
              }}
            />
            <mesh geometry={parts.legends[i]} material={letters} position-y={HEIGHT / 2 + 0.004} raycast={noRaycast} />
          </group>
        ))}
      </group>
    </>
  );
}
