import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { reducedMotion } from '../../lib/SectionCanvas';
import { H, W, buildModels } from './models';
import { OVER } from './over';

const FOV = 24;
const PITCH = 0.13;
const OPEN = -3.32; // the flap leans back a little
const AWAY = 0.36; // seconds the sheet needs to get back in before the flap may close
const { clamp } = THREE.MathUtils;
const spring = () => ({ at: 0, v: 0 });
type Spring = ReturnType<typeof spring>;

/** Moves a spring towards a target in small steps, so a slow frame cannot blow it up. */
function pull(s: Spring, to: number, stiff: number, damp: number, dt: number) {
  if (reducedMotion) {
    s.at = to;
    return;
  }
  for (let left = dt; left > 0; left -= 1 / 120) {
    const t = Math.min(left, 1 / 120);
    s.v += ((to - s.at) * stiff - s.v * damp) * t;
    s.at += s.v * t;
  }
}

type Props = { open: boolean; sheet: RefObject<HTMLElement | null>; onToggle: () => void; onReady: (ready: boolean) => void };

export function Envelope({ open, sheet, onToggle, onReady }: Props) {
  const m = useMemo(buildModels, []);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);

  const toy = useRef<THREE.Group>(null);
  const flap = useRef<THREE.Mesh>(null);
  const hole = useRef<THREE.Mesh>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const eyes = useRef<THREE.Group>(null);
  const glints = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const props = useRef<(THREE.Mesh | null)[]>([]);
  const planes = useRef<THREE.InstancedMesh>(null);

  const s = useRef({
    aside: 3.75, time: 0, shut: 9, burst: 99, hover: false, was: open,
    look: new THREE.Vector2(), turn: new THREE.Vector2(), moved: -9,
    flap: { at: open ? 1 : 0, v: 0 }, zoom: { at: open ? 1 : 0, v: 0 },
    // Height above the ground and squash of the envelope, the post box and the parcels.
    hops: [0, 1, 2].map(() => ({ up: 0, v: 0, press: spring() })),
    dummy: new THREE.Object3D(), next: new THREE.Vector3(), low: new THREE.Vector3(), high: new THREE.Vector3(),
  }).current;

  useEffect(() => {
    onReady(true);
    // If the graphics card drops the picture, the flat envelope takes over again.
    const lost = () => onReady(false);
    const back = () => onReady(true);
    const el = gl.domElement;
    el.addEventListener('webglcontextlost', lost);
    el.addEventListener('webglcontextrestored', back);
    return () => {
      el.removeEventListener('webglcontextlost', lost);
      el.removeEventListener('webglcontextrestored', back);
      onReady(false);
      Object.values(m).forEach((part) => 'dispose' in part && part.dispose());
    };
  }, [gl, m, onReady]);

  useLayoutEffect(() => {
    m.planeColors.forEach((c, i) => planes.current!.setColorAt(i, c));
    planes.current!.instanceColor!.needsUpdate = true;
  }, [m]);

  // The toy watches the pointer anywhere on the page, also over the links.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = gl.domElement.getBoundingClientRect();
      s.look.set(clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1));
      s.moved = s.time;
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [gl, s]);

  useEffect(() => {
    if (s.was === open) return;
    s.was = open;
    s.shut = 0;
    s.hover = false;
    gl.domElement.style.cursor = '';
    if (reducedMotion) return;
    s.hops[0].v = open ? 3.6 : 2.6;
    if (open) {
      s.burst = -0.35;
      s.hops[1].v = 2;
      s.hops[2].v = 2.6;
    }
  }, [gl, open, s]);

  const hop = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!reducedMotion) s.hops[i].v = 3.4;
  };
  const over = (toyItself: boolean) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    gl.domElement.style.cursor = 'pointer';
    if (toyItself) s.hover = true;
  };
  const out = () => {
    gl.domElement.style.cursor = '';
    s.hover = false;
  };

  /** The point in the plane of the sheet that is seen at a pixel of the canvas. */
  const under = (x: number, y: number, to: THREE.Vector3) => {
    to.set((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(camera).sub(camera.position);
    return to.multiplyScalar(-camera.position.z / to.z).add(camera.position);
  };

  const wide = width / height > 1.35;

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    s.time += dt;
    s.burst += dt;
    s.shut += dt;

    // The flap goes first when opening and last when closing. Hovering lifts it a little.
    pull(s.flap, open || (s.shut < AWAY && !reducedMotion) ? 1 : s.hover && !reducedMotion ? 0.13 : 0, 70, open ? 9 : 13, dt);
    pull(s.zoom, open ? 1 : 0, 26, 10, dt);
    if (s.flap.at < 0) {
      s.flap.at = 0;
      s.flap.v *= -0.3;
    }
    flap.current!.rotation.x = OPEN * Math.min(s.flap.at, 1.06);

    // Looking around: at the pointer, or by itself when there is none.
    const idle = s.time - s.moved > 4;
    const lx = reducedMotion ? 0 : idle ? Math.sin(s.time * 0.6) * 0.45 : s.look.x;
    const ly = reducedMotion ? 0 : idle ? Math.sin(s.time * 0.43) * 0.25 : s.look.y;
    const k = 1 - Math.exp(-6 * dt);
    s.turn.x += (lx - s.turn.x) * k;
    s.turn.y += (ly - s.turn.y) * k;
    const calm = 1 - s.zoom.at * 0.85; // stay in front of the sheet
    eyes.current!.position.set(s.turn.x * 0.07, s.turn.y * 0.05, 0);
    glints.current!.position.set(s.turn.x * 0.03, s.turn.y * 0.03, 0);
    const blink = s.time % 4.2;
    eyes.current!.scale.y = !reducedMotion && blink < 0.16 ? Math.max(0.12, Math.abs(blink - 0.08) / 0.08) : 1;
    const grin = s.hover || open ? 1.25 : 0.95;
    mouth.current!.scale.x += (grin - mouth.current!.scale.x) * k;
    mouth.current!.scale.y += (grin * (open ? 1.05 : 0.8) - mouth.current!.scale.y) * k;

    s.hops.forEach((h, i) => {
      if (h.up > 0 || h.v > 0) {
        h.v -= 17 * dt;
        h.up += h.v * dt;
        if (h.up <= 0) {
          h.press.v += h.v * 0.62;
          h.up = 0;
          h.v = 0;
        }
      }
      pull(h.press, 0, 260, 13, dt);
      const tall = 1 + clamp(h.press.at, -0.2, 0.15);
      const group = i ? props.current[i - 1] : toy.current;
      if (!group) return;
      group.position.y = h.up;
      const big = i ? 1 + s.zoom.at * 0.45 : 1;
      if (i) group.position.x = (i === 1 ? -1 : 1) * s.aside;
      group.scale.set(big * (1 - (tall - 1) * 0.6), big * tall * (i || reducedMotion ? 1 : 1 + Math.sin(s.time * 2.2) * 0.008), big);
    });
    toy.current!.rotation.set(-s.turn.y * 0.1 * calm, s.turn.x * 0.42 * calm, reducedMotion ? 0 : Math.sin(s.time * 1.1) * 0.018 - s.turn.x * 0.03);

    // Six planes leave the envelope when it opens. One circles while it is closed.
    const d = s.dummy;
    for (let i = 0; i < 7; i++) {
      if (i === 0) {
        const a = reducedMotion ? 0.7 : s.time * 0.55 + 0.7;
        const rx = 2.6;
        const spot = (b: number, to: THREE.Vector3) => to.set(Math.sin(b) * rx, 1.85 + Math.sin(b * 2) * 0.22, Math.cos(b) * 1.5);
        spot(a, d.position);
        d.scale.setScalar(wide ? 0.85 * clamp(1 - s.zoom.at * 2, 0, 1) : 0); // a phone has no room beside the envelope
        d.lookAt(spot(a + 0.06, s.next));
        d.rotateZ(-0.35);
      } else {
        const t = s.burst - i * 0.07;
        const side = (i - 3.5) / 2.5;
        const path = (u: number, to: THREE.Vector3) => to.set(side * (0.4 + u * 4.6), 1.7 + u * (3.4 - Math.abs(side) * 1.7) - u * u * 0.5, 0.2 + u * (i % 2 ? 1.1 : -0.8));
        path(Math.max(t, 0), d.position);
        d.scale.setScalar(t > 0 && t < 2.6 && !reducedMotion ? Math.min(1, t * 5) * 0.85 : 0);
        d.lookAt(path(Math.max(t, 0) + 0.05, s.next));
      }
      d.updateMatrix();
      planes.current!.setMatrixAt(i, d.matrix);
    }
    planes.current!.instanceMatrix.needsUpdate = true;

    // Near the closed envelope. Once the sheet is out it stands small in front of it.
    const room = height - OVER.top - OVER.bottom - OVER.button;
    const most = wide ? width / 10.4 : (width * 0.84) / W; // with the props beside it, or alone
    const near = Math.min(room / (H + 0.42), most, 165);
    const far = wide ? 62 : 48;
    const unit = near + (far - near) * s.zoom.at;
    // The post box and the parcels move out where the screen has room, and beside the sheet when it is there.
    const paper = sheet.current;
    const beside = (Math.min((paper?.offsetWidth ?? 0) / 2 + 150, width / 2 - 98) * 1.03) / unit; // 1.03: they stand further away
    const rest = clamp(width / 2 / unit - 2.2, 3.75, 4.9);
    s.aside = rest + (Math.max(beside, 3.75) - rest) * clamp(s.zoom.at, 0, 1);
    const dist = height / 2 / Math.tan((FOV * Math.PI) / 360) / unit;
    const y = (height / 2 - OVER.bottom - OVER.button - 8) / unit;
    camera.fov = FOV;
    camera.near = 1;
    camera.far = dist * 2.5;
    camera.position.set(0, y + dist * PITCH, dist);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // The hole follows the real sheet: the flap is seen behind it, the front of the envelope before it.
    const cut = !!paper && (open || s.shut < AWAY + 0.1);
    hole.current!.visible = cut;
    if (cut) {
      const c = gl.domElement.getBoundingClientRect();
      const p = paper.getBoundingClientRect();
      under(p.left - c.left, p.bottom - c.top, s.low);
      under(p.right - c.left, p.top - c.top, s.high);
      hole.current!.position.set((s.low.x + s.high.x) / 2, (s.low.y + s.high.y) / 2, 0);
      hole.current!.scale.set(s.high.x - s.low.x, s.high.y - s.low.y, 1);
    }
    const reach = 7 + clamp(s.zoom.at, 0, 1) * 4;
    const eye = sun.current!.shadow.camera;
    if (Math.abs(eye.right - reach) > 0.01) {
      eye.left = -reach;
      eye.right = reach;
      eye.updateProjectionMatrix();
    }
  });

  return (
    <>
      <hemisphereLight args={['#fffdf6', '#e8dcc0', 2.5]} />
      <directionalLight
        ref={sun} position={[-2.6, 11, 6.5]} intensity={1.75} color="#fff8e8" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-5}
        shadow-camera-far={26} shadow-normalBias={0.03}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <shadowMaterial color="#5e1206" opacity={0.42} />
      </mesh>

      <group
        ref={toy}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        onPointerOver={over(true)}
        onPointerOut={out}
      >
        <group position-y={H / 2}>
          <mesh geometry={m.envelope} material={m.painted} castShadow receiveShadow />
          <mesh ref={flap} geometry={m.flap} material={m.painted} position={[0, H / 2 - 0.02, 0]} castShadow receiveShadow />
          <group position={[0, -0.5, 0.27]}>
            <group ref={eyes}>
              <mesh geometry={m.eye} material={m.ink} position-x={-0.66} />
              <mesh geometry={m.eye} material={m.ink} position-x={0.66} />
              <group ref={glints}>
                <mesh geometry={m.glint} material={m.white} position={[-0.62, 0.06, 0.05]} />
                <mesh geometry={m.glint} material={m.white} position={[0.7, 0.06, 0.05]} />
              </group>
            </group>
            <mesh ref={mouth} geometry={m.smile} material={m.ink} position={[0, -0.18, -0.01]} />
          </group>
        </group>
      </group>

      <mesh ref={hole} material={m.hole} renderOrder={-1} visible={false} raycast={() => null}><planeGeometry /></mesh>

      {wide && [m.postbox, m.parcels].map((g, i) => (
        <mesh
          key={i} ref={(el) => void (props.current[i] = el)} geometry={g} material={m.painted} castShadow receiveShadow
          position-z={-0.9} rotation-y={i ? -0.1 : 0.3} onClick={hop(i + 1)} onPointerOver={over(false)} onPointerOut={out}
        />
      ))}
      <instancedMesh ref={planes} args={[m.plane, m.folded, 7]} castShadow frustumCulled={false} raycast={() => null} />
    </>
  );
}
