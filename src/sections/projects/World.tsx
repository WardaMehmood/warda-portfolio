import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { projects } from '../../content';
import { reducedMotion } from '../../lib/SectionCanvas';
import { models, R, ROAD, spot, STEP } from './models';
import { wrap, type Ride } from './useRide';

const FOV = 24;
const PITCH = 0.3;
const N = projects.length;

/** Keeps the planet at a chosen pixel size, with its top at a chosen height of the canvas. */
function Camera() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  useLayoutEffect(() => {
    const phone = width < 700 && height < 700;
    const unit = (phone ? Math.min(width * 0.47, 200) : Math.min(width * 0.33, height * 0.36, 330)) / R; // pixels per unit
    const top = phone ? 116 : height * 0.45;
    const dist = height / 2 / Math.tan((FOV * Math.PI) / 360) / unit;
    const y = R - (height / 2 - top) / unit;
    camera.fov = FOV;
    camera.near = 1;
    camera.far = dist * 2;
    camera.position.set(0, y + dist * PITCH, dist);
    camera.lookAt(0, y, 0);
    // The wide canvas runs on behind the cards, so nothing is cut off at its edge.
    if (phone) camera.clearViewOffset();
    else camera.setViewOffset(width, height, width * 0.11, 0, width, height);
    camera.updateProjectionMatrix();
  }, [camera, width, height]);
  return null;
}

export function World({ ride, onPick }: { ride: Ride; onPick: (i: number) => void }) {
  const m = useMemo(() => models(projects), []);
  const planet = useRef<THREE.Group>(null);
  const bus = useRef<THREE.Group>(null);
  const axles = useRef<(THREE.Mesh | null)[]>([]);
  const marks = useRef<(THREE.Mesh | null)[]>([]);
  const clouds = useRef<THREE.Group>(null);
  const state = useRef({ pos: ride.pos, facing: 0, land: 9, away: false, lean: 0 }).current;

  const places = useMemo(
    () =>
      projects.map((_, i) => ({
        mark: spot(i * STEP, -0.06, -0.03),
        sign: spot(i * STEP, 0.84, -0.02).multiply(new THREE.Matrix4().makeRotationX(-0.55)),
      })),
    [],
  );

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const moved = ride.pos - state.pos;
    state.pos = ride.pos;
    const speed = moved / Math.max(dt, 0.001);
    planet.current!.rotation.z = ride.pos * STEP;

    const gap = Math.abs(ride.pos - Math.round(ride.pos));
    if (gap > 0.2) state.away = true;
    if (state.away && gap < 0.03 && Math.abs(speed) < 0.6 && !ride.dragging) {
      state.away = false;
      state.land = 0;
    }
    state.land += dt;
    const spring = reducedMotion ? 0 : Math.exp(-4.2 * state.land) * Math.sin(13 * state.land);

    for (let i = 0; i < N; i++) {
      const near = Math.max(0, 1 - Math.abs(wrap(i - ride.pos, N)));
      const size = 0.8 + 0.24 * near * near * (3 - 2 * near);
      marks.current[i]?.scale.set(size * (1 - spring * 0.1 * near), size * (1 + spring * 0.2 * near), size * (1 - spring * 0.1 * near));
    }

    const b = bus.current!;
    if (Math.abs(speed) > 0.12) state.facing = speed < 0 ? Math.PI : 0;
    b.rotation.y = reducedMotion ? state.facing : THREE.MathUtils.damp(b.rotation.y, state.facing, 7, dt);
    state.lean = THREE.MathUtils.damp(state.lean, Math.min(0.07, Math.abs(speed) * 0.03), 6, dt);
    const heading = Math.cos(b.rotation.y);
    b.rotation.z = reducedMotion ? 0 : state.lean * Math.abs(heading) - spring * 0.05;
    const rumble = reducedMotion ? 0 : Math.abs(Math.sin(clock.elapsedTime * 10)) * 0.008 * (1 + Math.min(4, Math.abs(speed) * 2));
    b.position.y = R + 0.012 + rumble + Math.max(0, spring) * 0.22;
    for (const a of axles.current) if (a) a.rotation.z -= (Math.abs(moved) * STEP * R) / 0.135;

    if (!reducedMotion && clouds.current)
      clouds.current.children.forEach((c, i) => (c.position.x = c.userData.x + Math.sin(clock.elapsedTime * 0.22 + i * 2) * 0.25));
  });

  const { width, height } = useThree((s) => s.size);
  const phone = width < 700 && height < 700;

  return (
    <>
      <Camera />
      <hemisphereLight args={['#ffffff', '#5fa58d', 1.9]} />
      <directionalLight position={[-5, 11, 9]} intensity={2.5} color="#fff3da" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-normalBias={0.035} shadow-radius={4}>
        <orthographicCamera attach="shadow-camera" args={[-4.6, 4.6, 5.2, -4.2, 1, 30]} />
      </directionalLight>

      <group ref={planet}>
        <mesh geometry={m.world} material={m.paint} castShadow receiveShadow />
        {projects.map((p, i) => (
          <group key={p.id}>
            <group matrixAutoUpdate={false} matrix={places[i].mark}>
              <mesh ref={(o) => void (marks.current[i] = o)} geometry={m.landmarks[i]} material={m.paint} castShadow receiveShadow />
              <mesh
                geometry={m.hit}
                visible={false}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!ride.moved) onPick(i);
                }}
                onPointerOver={() => (document.body.style.cursor = 'pointer')}
                onPointerOut={() => (document.body.style.cursor = '')}
              />
            </group>
            <group matrixAutoUpdate={false} matrix={places[i].sign}>
              <mesh geometry={m.sign} material={m.paint} castShadow receiveShadow />
              <mesh geometry={m.face} material={m.signs[i]} position={[0, 0.52, 0.053]} />
            </group>
          </group>
        ))}
      </group>

      <group rotation-x={ROAD}>
        <group ref={bus} position-y={R}>
          <mesh geometry={m.bus} material={m.paint} castShadow receiveShadow />
          {[-0.37, 0.37].map((x, i) => (
            <mesh key={x} ref={(o) => void (axles.current[i] = o)} geometry={m.axle} material={m.paint} position={[x, 0.13, 0]} castShadow />
          ))}
        </group>
      </group>

      <group ref={clouds}>
        {(phone ? [[-2.55, 4.35, 0.36], [2.7, 4.3, 0.34]] : [[3.35, 5.15, 0.6], [1.75, 5.85, 0.32]]).map(([x, y, s]) => (
          <mesh key={x} geometry={m.cloud} material={m.paint} position={[x, y, -2]} scale={s} userData={{ x }} />
        ))}
      </group>
    </>
  );
}
