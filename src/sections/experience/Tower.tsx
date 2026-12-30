import { useEffect, useImperativeHandle, useMemo, useRef, type Ref, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Group } from 'three';
import { reducedMotion } from '../../lib/SectionCanvas';
import { HEIGHTS, TOTAL, blocks } from './blocks';
import { buildModels } from './models';

export type TowerApi = { shake: () => void };
type Props = {
  api: Ref<TowerApi>;
  landed: number;
  active: number;
  settled: RefObject<number>;
  onChoose: (i: number) => void;
  onReady: (ready: boolean) => void;
};

const STEP = 1 / 120;
const PLINTH = 0.36;
const FOV = 26;
const SLIDE = [0, 0.14, -0.08, 0.06, -0.12, 0.06];
const TWIST = [0.06, 0, -0.14, 0.07, -0.12, 0.13];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const ease = (rate: number, dt: number) => (reducedMotion ? 1 : 1 - Math.exp(-rate * dt));

/**
 * gap: space above the block below. squash: how compressed. bend: tilt against the block below.
 * wait: seconds until it starts to fall, -1 while its turn has not come.
 */
const block = (gap: number, wait: number) => ({ gap, fall: 0, squash: 0, press: 0, bend: 0, sway: 0, lift: 0, wait });

export function Tower({ api, landed, active, settled, onChoose, onReady }: Props) {
  const models = useMemo(buildModels, []);
  const groups = useRef<(Group | null)[]>([]);
  const body = useRef<ReturnType<typeof block>[] | null>(null);
  body.current ??= blocks.map((_, i) => block(0, i < settled.current ? 0 : -1));
  const view = useRef({ y: 0, tall: 0, yaw: 0, late: 0, time: 0 });
  const { camera, size, gl } = useThree();

  useEffect(() => {
    onReady(true);
    return () => onReady(false);
  }, [onReady]);

  // Queue the blocks whose turn has come, one shortly after another.
  useEffect(() => {
    let queue = 0;
    for (let i = settled.current; i < landed; i++) {
      body.current![i] = reducedMotion ? block(0, 0) : block(9, 0.02 + queue++ * 0.16);
    }
    settled.current = Math.max(settled.current, landed);
  }, [landed, settled]);

  useImperativeHandle(api, () => ({
    shake: () => {
      const side = Math.random() < 0.5 ? -1 : 1;
      body.current!.forEach((b, i) => {
        if (b.wait !== 0) return;
        b.sway += side * (0.5 + i * 0.05);
        if (b.gap === 0 && i > 0) b.fall = 2.2 + i * 0.45;
      });
    },
  }), []);

  // Every value is pulled back to rest and limited, so the tower always recovers.
  const step = (dt: number) => {
    const all = body.current!;
    all.forEach((b, i) => {
      if (b.wait < 0) return;
      if (b.wait > 0) {
        b.wait = Math.max(0, b.wait - dt);
        return;
      }
      if (b.gap > 0 || b.fall > 0) {
        b.fall -= 40 * dt;
        b.gap += b.fall * dt;
        if (b.gap <= 0) {
          const hit = Math.min(-b.fall, 26);
          b.gap = 0;
          b.fall = hit > 5 ? hit * 0.16 : 0;
          b.press -= hit * 0.17;
          // The blow travels down the tower and gets weaker.
          for (let j = i - 1, share = 0.07; j >= 0; j--, share *= 0.6) all[j].press -= hit * share;
          for (let j = 1; j <= i; j++) all[j].sway += (i % 2 ? 1 : -1) * hit * 0.0035;
        }
      }
      b.press += (-300 * b.squash - 14 * b.press) * dt;
      b.squash = clamp(b.squash + b.press * dt, -0.26, 0.16);
      b.sway += (-85 * b.bend - 3.6 * b.sway) * dt;
      b.bend = clamp(b.bend + b.sway * dt, -0.075, 0.075);
    });
  };

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const v = view.current;
    v.time += dt;
    v.late += dt;
    while (v.late >= STEP) {
      step(STEP);
      v.late -= STEP;
    }

    let x = 0;
    let y = PLINTH;
    let tilt = 0;
    body.current!.forEach((b, i) => {
      const g = groups.current[i];
      if (!g) return;
      g.visible = b.wait === 0;
      if (b.wait !== 0) return;
      b.lift += ((i === active ? 1 : 0) - b.lift) * ease(7, dt);
      if (i) tilt += b.bend;
      const tall = 1 + b.squash;
      const wide = 1 - b.squash * 0.55;
      const n = i % SLIDE.length;
      g.position.set(x - Math.sin(tilt) * b.gap + SLIDE[n], y + Math.cos(tilt) * b.gap, b.lift * 0.3);
      g.rotation.set(0, TWIST[n] * (1 - b.lift * 0.6), tilt);
      g.scale.set(wide, tall, wide);
      if (!reducedMotion) models.blocks[i].tick?.(v.time, b.lift);
      const reach = HEIGHTS[i] * tall + b.gap;
      x -= Math.sin(tilt) * reach;
      y += Math.cos(tilt) * reach;
    });

    // Close to the first blocks, further back as the tower grows, all of it for the last one.
    const small = size.height < 480;
    const last = active === blocks.length - 1;
    const below = HEIGHTS.slice(0, active).reduce((a, h) => a + h, PLINTH);
    let tall = last ? TOTAL + (small ? 5.4 : 4) : small ? 6.3 : 7.6 + active * 0.35;
    tall = Math.max(tall, (6.1 * size.height) / size.width);
    const middle = last ? TOTAL / 2 + (small ? 1.5 : 0.35) : Math.max(below + HEIGHTS[active] / 2 + (small ? 0.75 : 0.1), 1.9);
    const yaw = (active % 2 ? -0.2 : 0.2) + (reducedMotion ? 0 : state.pointer.x * 0.12);
    const k = v.tall ? ease(3.4, dt) : 1;
    v.y += (middle - v.y) * k;
    v.tall += (tall - v.tall) * k;
    v.yaw += (yaw - v.yaw) * k;
    const far = v.tall / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.position.set(Math.sin(v.yaw) * far, v.y + far * 0.17, Math.cos(v.yaw) * far);
    camera.lookAt(0, v.y, 0);
  });

  return (
    <>
      <hemisphereLight args={['#fffaf0', '#e2a45c', 2.1]} />
      <directionalLight
        position={[-6, 15, 11]} intensity={2.3} color="#fff3dc" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={12} shadow-camera-bottom={-10}
        shadow-camera-far={45} shadow-normalBias={0.04}
      />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial color="#7a4a12" opacity={0.3} />
      </mesh>
      <primitive object={models.plinth} />
      {blocks.map((b, i) => (
        <group
          key={b.place}
          visible={false}
          ref={(g) => void (groups.current[i] = g)}
          onClick={(e) => {
            e.stopPropagation();
            onChoose(i);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            gl.domElement.style.cursor = 'pointer';
          }}
          onPointerOut={() => (gl.domElement.style.cursor = '')}
        >
          <primitive object={models.blocks[i].group} />
        </group>
      ))}
    </>
  );
}
