import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { reducedMotion } from '../../lib/SectionCanvas';
import { C, DISC, DISC_TOP, HOOK, SIDE_TOP, SIDE_X, STEP_TOP, TROPHY_TOP, buildModels } from './models';

export type StageApi = { burst: () => void; flip: (medal: number) => void; spin: (by: number) => void };
type Props = { pick: number; api: Ref<StageApi>; onTrophy: () => void; onMedal: (medal: number) => void; onReady: (ready: boolean) => void };

// Order follows `achievements`: the trophy, then the medal on the left, then the one on the right.
const TURN = [0, 0.86, -0.86];
const SIDES = [-1, 1];
const PIECES = 190;
const BULBS = 34;
const PAPERS = [C.sun, C.tomato, C.cobalt, C.cream, C.mint].map((c) => new THREE.Color(c));
const LAMP = new THREE.Vector3(-3.4, 12, 8);

const damp = THREE.MathUtils.damp;
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const p = new THREE.Vector3();
const s = new THREE.Vector3();
const aim = new THREE.Vector3();
const down = new THREE.Vector3(0, -1, 0);
const colour = new THREE.Color();
const lit = new THREE.Color('#ffdf9a');
const unlit = new THREE.Color('#a5641c');

function makeConfetti() {
  return { pos: new Float32Array(PIECES * 3), vel: new Float32Array(PIECES * 3), rot: new Float32Array(PIECES * 3), life: new Float32Array(PIECES).fill(-1), live: false };
}

export function Stage({ pick, api, onTrophy, onMedal, onReady }: Props) {
  const models = useMemo(buildModels, []);
  useEffect(() => () => Object.values(models).flat().forEach((g) => g.dispose()), [models]);

  const camera = useThree((t) => t.camera) as THREE.PerspectiveCamera;
  const gl = useThree((t) => t.gl);
  const size = useThree((t) => t.size);
  const table = useRef<THREE.Group>(null!);
  const trophy = useRef<THREE.Group>(null!);
  const hung = useRef<THREE.Group[]>([]);
  const lamp = useRef<THREE.SpotLight>(null!);
  const beam = useRef<THREE.Mesh>(null!);
  const papers = useRef<THREE.InstancedMesh>(null!);
  const bulbs = useRef<THREE.InstancedMesh>(null!);
  const confetti = useMemo(makeConfetti, []);
  const wide = size.width >= 900;

  // Tells the section when there is really something to see, also after the browser drops the context.
  const shown = useRef(false);
  useEffect(() => () => onReady(false), [onReady]);

  const sim = useRef({
    turn: TURN[pick], face: 0.3, spin: 0, dragging: false, lastX: 0, moved: 0, camX: 0, chase: -1,
    medals: SIDES.map(() => ({ flips: 0, yaw: 0, yawV: 0, swing: 0, swingV: 0, side: 0, sideV: 0 })),
  });

  // The stage sits right of the text on a wide screen and in the middle on a narrow one.
  const fit = useMemo(() => {
    const room = wide ? size.width * 0.58 : size.width;
    const perUnit = Math.tan(THREE.MathUtils.degToRad(14)) * 2;
    const units = Math.max(6.7, (wide ? 7.5 : 7.05) * (size.height / room));
    return units / perUnit;
  }, [size, wide]);
  // On a phone the heading lies over the top of the stage, so the podium is centred in what is left.
  const centre = wide ? size.height / 2 : 198 + Math.min(size.width * 0.52, 320);
  // Raises the swags so their hem ends just under the navigation, whatever the size of the stage.
  const lift = ((centre - (wide ? 100 : 84)) / size.height) * (fit + 4.2) * Math.tan(THREE.MathUtils.degToRad(14)) * 2 - (wide ? 3.75 : 3.4);
  useEffect(() => {
    if (wide) camera.setViewOffset(size.width, size.height, -size.width * 0.185, 0, size.width, size.height);
    else camera.setViewOffset(size.width, size.height, 0, size.height / 2 - centre, size.width, size.height);
    camera.updateProjectionMatrix();
  }, [camera, size, wide, centre]);

  useEffect(() => {
    const one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < BULBS; i++) {
      const a = (i / BULBS) * Math.PI * 2;
      bulbs.current.setMatrixAt(i, m.compose(p.set(Math.sin(a) * (DISC + 0.05), 0.15, Math.cos(a) * (DISC + 0.05)), q.identity(), one));
      bulbs.current.setColorAt(i, i % 2 ? lit : unlit);
    }
    bulbs.current.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < PIECES; i++) {
      papers.current.setMatrixAt(i, m.makeScale(0, 0, 0));
      papers.current.setColorAt(i, PAPERS[i % PAPERS.length]);
    }
    papers.current.instanceMatrix.needsUpdate = true;
  }, []);

  useImperativeHandle(api, () => ({
    burst() {
      const { pos, vel, rot, life } = confetti;
      for (let i = 0; i < PIECES; i++) {
        const a = Math.random() * Math.PI * 2;
        const out = 0.4 + Math.random() * 2.7;
        rot.set([Math.random() * 6, Math.random() * 6, Math.random() * 6], i * 3);
        if (reducedMotion) {
          // No flight: the paper is simply lying on the stage.
          const r = 1.9 + Math.random() * 2.6;
          pos.set([Math.sin(a) * r, 0, Math.cos(a) * r], i * 3);
          vel.fill(0, i * 3, i * 3 + 3);
        } else {
          pos.set([Math.sin(a) * 0.4, STEP_TOP + TROPHY_TOP - 0.2, Math.cos(a) * 0.4], i * 3);
          vel.set([Math.sin(a) * out, 5.4 + Math.random() * 4.2, Math.cos(a) * out], i * 3);
        }
        life[i] = 5 + Math.random() * 2;
      }
      confetti.live = true;
      if (!reducedMotion) sim.current.spin += 7;
    },
    flip(i) {
      const one = sim.current.medals[i];
      one.flips++;
      one.swingV += 1.6;
    },
    spin(by) {
      sim.current.spin += by;
    },
  }), [confetti]);

  useFrame(({ clock, pointer }, delta) => {
    const drawing = !gl.getContext().isContextLost();
    if (drawing !== shown.current) onReady((shown.current = drawing));
    const dt = Math.min(delta, 1 / 20);
    const t = clock.elapsedTime;
    const now = sim.current;
    const quick = reducedMotion ? 1000 : 1;

    now.turn = damp(now.turn, TURN[pick], 3.6 * quick, dt);
    table.current.rotation.y = now.turn;

    if (!now.dragging) {
      now.face += now.spin * dt;
      now.spin = damp(now.spin, 0, 1.7, dt);
      // Once a spin has nearly run out, the nearer star comes to the front and sways there.
      const front = Math.round(now.face / Math.PI) * Math.PI + (reducedMotion ? 0 : Math.sin(t * 0.7) * 0.32);
      if (Math.abs(now.spin) < 0.9) now.face = damp(now.face, front, 2.2, dt);
    }
    trophy.current.rotation.y = now.face - now.turn; // the star keeps facing the front of the stage

    now.medals.forEach((one, i) => {
      const chosen = pick === i + 1;
      const home = SIDES[i] * 0.42; // the frame's own angle on the turntable
      const goal = one.flips * Math.PI + (chosen ? -TURN[i + 1] - home : 0);
      if (reducedMotion) one.yaw = goal;
      else {
        one.yawV += ((goal - one.yaw) * 34 - one.yawV * 5.2) * dt;
        one.yaw += one.yawV * dt;
        const breeze = Math.sin(t * 1.1 + i * 2) * 0.35;
        one.swingV += (-one.swing * 21 - one.swingV * 1.15 + breeze) * dt;
        one.swing += one.swingV * dt;
        one.sideV += (-one.side * 21 - one.sideV * 1.3 + breeze * 0.4) * dt;
        one.side += one.sideV * dt;
      }
      hung.current[i].rotation.set(one.swing, one.yaw, one.side);
    });

    // The lamp follows whatever is chosen, wherever the turntable has carried it.
    const x = pick === 0 ? 0 : SIDES[pick - 1] * SIDE_X;
    p.set(Math.cos(now.turn) * x, pick === 0 ? STEP_TOP + 1.3 : SIDE_TOP + 0.9, -Math.sin(now.turn) * x);
    aim.set(damp(aim.x, p.x, 4 * quick, dt), damp(aim.y, p.y, 4 * quick, dt), damp(aim.z, p.z, 4 * quick, dt));
    lamp.current.target.position.copy(aim);
    lamp.current.target.updateMatrixWorld();
    beam.current.quaternion.setFromUnitVectors(down, s.copy(aim).sub(LAMP).normalize());

    now.camX = damp(now.camX, p.x * 0.35 + (reducedMotion ? 0 : pointer.x * 0.45), 2.6 * quick, dt);
    camera.position.set(now.camX, 3.75, fit);
    camera.lookAt(now.camX * 0.45, wide ? 2.42 : 2.5, 0);

    const step = Math.floor(t * 3.2);
    if (step !== now.chase && !reducedMotion) {
      now.chase = step;
      for (let i = 0; i < BULBS; i++) bulbs.current.setColorAt(i, colour.copy((i + step) % 3 ? unlit : lit));
      bulbs.current.instanceColor!.needsUpdate = true;
    }

    if (confetti.live) {
      const { pos, vel, rot, life } = confetti;
      let any = false;
      for (let i = 0; i < PIECES; i++) {
        if (life[i] < 0) continue;
        any = true;
        life[i] -= dt;
        const j = i * 3;
        const ground = (Math.hypot(pos[j], pos[j + 2]) < DISC ? DISC_TOP : 0) + 0.02;
        const falling = pos[j + 1] > ground;
        if (falling) {
          vel[j + 1] = Math.max(vel[j + 1] - 9 * dt, -2.1);
          vel[j] *= 1 - 0.7 * dt;
          vel[j + 2] *= 1 - 0.7 * dt;
          pos[j] += (vel[j] + Math.sin(t * 3 + i) * 0.35) * dt;
          pos[j + 1] += vel[j + 1] * dt;
          pos[j + 2] += vel[j + 2] * dt;
          rot[j] += (2 + (i % 5)) * dt;
          rot[j + 1] += (1 + (i % 3)) * dt;
        } else pos[j + 1] = ground;
        const k = life[i] <= 0 ? 0 : Math.min(1, life[i] * 1.6);
        q.setFromEuler(falling ? e.set(rot[j], rot[j + 1], rot[j + 2]) : e.set(-Math.PI / 2, 0, rot[j + 2]));
        papers.current.setMatrixAt(i, m.compose(p.set(pos[j], pos[j + 1], pos[j + 2]), q, s.set(k, k, k)));
      }
      papers.current.instanceMatrix.needsUpdate = true;
      confetti.live = any;
    }
  });

  const point = (on: boolean) => () => void (gl.domElement.style.cursor = on ? 'grab' : '');
  const grab = {
    onPointerDown(ev: ThreeEvent<PointerEvent>) {
      ev.stopPropagation();
      (ev.target as Element).setPointerCapture(ev.pointerId);
      Object.assign(sim.current, { dragging: true, lastX: ev.clientX, moved: 0, spin: 0 });
      gl.domElement.style.cursor = 'grabbing';
    },
    onPointerMove(ev: ThreeEvent<PointerEvent>) {
      const now = sim.current;
      if (!now.dragging) return;
      const dx = ev.clientX - now.lastX;
      now.lastX = ev.clientX;
      now.moved += Math.abs(dx);
      now.face += dx * 0.011;
      now.spin = now.spin * 0.6 + dx * 0.24;
    },
    onPointerUp() {
      const now = sim.current;
      if (!now.dragging) return;
      now.dragging = false;
      gl.domElement.style.cursor = 'grab';
      if (now.moved < 6) onTrophy();
    },
    onPointerCancel: () => void (sim.current.dragging = false),
    onPointerOver: point(true),
    onPointerOut: point(false),
  };

  return (
    <>
      <hemisphereLight args={['#fff3dc', '#3a8a78', 1.7]} />
      <directionalLight position={[6, 6, 9]} intensity={0.7} color="#ffe6bf" />
      <spotLight
        ref={lamp}
        position={LAMP}
        color="#ffdca0"
        intensity={3.6}
        decay={0}
        angle={0.235}
        penumbra={0.35}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={5}
        shadow-camera-far={24}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={5}
      />
      <mesh ref={beam} geometry={models.beam} position={LAMP}>
        <meshBasicMaterial color="#ffe2ae" transparent opacity={0.055} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <Environment resolution={128} frames={1} environmentIntensity={0.5}>
        <color attach="background" args={['#a8834a']} />
        <Lightformer form="rect" intensity={5} color="#fff1d4" position={[-4, 5, 5]} scale={[5, 4, 1]} />
        <Lightformer form="rect" intensity={3} color="#ffd48a" position={[6, 2, 4]} scale={[2, 6, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffffff" position={[0, 1, -7]} scale={[9, 3, 1]} />
      </Environment>

      <mesh geometry={models.curtain} position={[0, 5.6, -5]} receiveShadow>
        <meshStandardMaterial color={C.curtain} roughness={0.9} envMapIntensity={0.2} />
      </mesh>
      <mesh geometry={models.valance} position={[0, lift, -4.2]}>
        <meshStandardMaterial vertexColors roughness={0.8} envMapIntensity={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={models.floor} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.7} envMapIntensity={0.4} />
      </mesh>

      <group ref={table}>
        <mesh geometry={models.turntable} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.55} />
        </mesh>
        <instancedMesh ref={bulbs} args={[models.bulb, undefined, BULBS]}>
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>

        <group ref={trophy} position={[0, STEP_TOP, 0]}>
          <mesh geometry={models.cup} castShadow receiveShadow>
            <meshStandardMaterial color="#ffb01f" metalness={0.45} roughness={0.22} emissive="#ff9a00" emissiveIntensity={0.16} envMapIntensity={1.7} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={models.trophy} castShadow receiveShadow>
            <meshStandardMaterial vertexColors roughness={0.5} />
          </mesh>
          <mesh position={[0, TROPHY_TOP / 2, 0]} {...grab}>
            <cylinderGeometry args={[1.35, 0.8, TROPHY_TOP + 0.1, 12]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>

        {SIDES.map((side, i) => (
          <group key={side} position={[side * SIDE_X, SIDE_TOP, 0]} rotation-y={side * 0.42}>
            <mesh geometry={models.frames[i]} castShadow receiveShadow>
              <meshStandardMaterial vertexColors roughness={0.5} />
            </mesh>
            <group ref={(g) => { if (g) hung.current[i] = g; }} position={[0, HOOK, 0]}>
              <mesh
                geometry={models.medals[i]}
                castShadow
                receiveShadow
                onClick={(ev) => {
                  ev.stopPropagation();
                  if (ev.delta < 8) onMedal(i);
                }}
                onPointerOver={(ev) => {
                  ev.stopPropagation();
                  gl.domElement.style.cursor = 'pointer';
                  sim.current.medals[i].swingV -= 1.5;
                  sim.current.medals[i].sideV += 1.1;
                }}
                onPointerOut={point(false)}
              >
                <meshStandardMaterial vertexColors roughness={0.38} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      <instancedMesh ref={papers} args={[models.paper, undefined, PIECES]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </>
  );
}
