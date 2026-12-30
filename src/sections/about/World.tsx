import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { person } from '../../content';
import { reducedMotion } from '../../lib/SectionCanvas';
import { createKit } from './kit';
import { BADGE, createLanyard, type Hand } from './lanyard';
import { createToys, type ToyState } from './toys';
import portrait from './portrait.webp';

import { TALK } from './line';

/** What the section and the 3D world tell each other. Positions are pixels inside the section. */
export type Shared = {
  turns: number; // half turns so far: odd numbers show the answer side
  answer: number;
  awake: boolean;
  toys: ToyState;
  pointer: { x: number; y: number; vx: number; vy: number; inside: boolean };
  held: 'badge' | number | null;
  mood: number; // counts the questions asked

  hit: (x: number, y: number) => 'badge' | number | null;
  act: (toy: number) => void;
};

type Props = { shared: Shared; spot: RefObject<HTMLDivElement | null>; section: RefObject<HTMLElement | null> };

export default function World(props: Props) {
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  // The print is drawn once the picture and both fonts are ready.
  useEffect(() => {
    let live = true;
    const img = new Image();
    img.src = portrait;
    Promise.all([
      img.decode(),
      document.fonts.load('400 40px "Dela Gothic One"', person.name).catch(() => null),
      document.fonts.load('600 40px Figtree', person.role).catch(() => null),
    ]).then(() => live && setPhoto(img)).catch(() => {});
    return () => { live = false; };
  }, []);
  return photo && <Hanging {...props} photo={photo} />;
}

function Hanging({ shared, spot, section, photo }: Props & { photo: HTMLImageElement }) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const world = useMemo(() => {
    const kit = createKit(gl);
    const lanyard = createLanyard(kit, person, photo, TALK, shared.turns);
    return { kit, lanyard, toys: createToys(kit, shared.toys) };
  }, [gl, photo, shared]);
  useEffect(() => () => world.kit.dispose(), [world]);
  const light = useRef<THREE.DirectionalLight>(null);
  const view = useRef({ unit: 100, ready: false, mood: shared.mood, held: null as Shared['held'], cursor: '' });
  const hand = useMemo<Hand>(() => ({ held: false, x: 0, y: 0, nearX: 0, nearY: 0, push: 0 }), []);
  const touch = useMemo(() => ({ x: 0, y: 0, vx: 0, vy: 0, free: false }), []);

  // One world unit is `unit` pixels at the badge, whatever the size of the section.
  useLayoutEffect(() => {
    const box = gl.domElement.getBoundingClientRect();
    const s = spot.current!.getBoundingClientRect();
    const tall = size.width <= 860;
    const unit = Math.min((s.height * (tall ? 0.6 : 0.62)) / BADGE.h, (s.width * (tall ? 0.56 : 0.49)) / BADGE.w, 156);
    camera.aspect = size.width / size.height;
    camera.position.set(0, 0, size.height / unit / (2 * Math.tan((camera.fov * Math.PI) / 360)));
    camera.near = 1;
    camera.far = camera.position.z + 20;
    camera.updateProjectionMatrix();
    const area = {
      x: (s.left - box.left + s.width / 2 - size.width / 2) / unit,
      y: (size.height / 2 - (s.top - box.top + s.height / 2)) / unit,
      w: s.width / unit,
      h: s.height / unit,
    };
    const y = area.y - area.h * (tall ? 0.06 : 0.01);
    world.lanyard.place(area.x, size.height / 2 / unit, y, view.current.ready ? null : reducedMotion ? 0 : 0.5);
    world.toys.place(area, { w: size.width / unit, h: size.height / unit }, tall);
    view.current.unit = unit;
    view.current.ready = true;
    const l = light.current!;
    l.position.set(area.x - 5, y + 9, 13);
    l.target.position.set(area.x, y, 0);
    l.target.updateMatrixWorld();

    const at = (x: number, py: number) => [(x - size.width / 2) / unit, (size.height / 2 - py) / unit] as const;
    shared.hit = (x, py) => {
      const [wx, wy] = at(x, py);
      const toy = world.toys.hit(wx, wy);
      if (toy >= 0) return toy;
      const { centre, up } = world.lanyard;
      const dx = wx - centre.x, dy = wy - centre.y;
      return Math.abs(dx * up.y - dy * up.x) < BADGE.w / 2 && Math.abs(dx * up.x + dy * up.y) < BADGE.h / 2 ? 'badge' : null;
    };
    shared.act = (toy) => world.toys.act(toy);
  }, [world, camera, gl, size, spot, shared]);
  useEffect(() => () => { shared.hit = () => null; }, [shared]);

  useFrame((_, delta) => {
    const s = view.current, { lanyard, toys } = world, p = shared.pointer;
    const dt = Math.min(delta, 0.04);
    const x = (p.x - size.width / 2) / s.unit, y = (size.height / 2 - p.y) / s.unit;

    if (shared.held !== s.held) {
      if (typeof s.held === 'number') toys.drop();
      if (typeof shared.held === 'number') toys.hold(shared.held);
      s.held = shared.held;
    }
    const free = p.inside && shared.held === null;
    hand.held = shared.held === 'badge';
    hand.x = touch.x = x;
    hand.y = touch.y = y;
    touch.vx = p.vx / s.unit;
    touch.vy = -p.vy / s.unit;
    touch.free = free;
    const dx = x - lanyard.centre.x, dy = y - lanyard.centre.y;
    const over = free && Math.abs(dx) < 2.2 && Math.abs(dy) < 3;
    hand.nearX = over ? THREE.MathUtils.clamp(dx / 1.7, -1, 1) : 0;
    hand.nearY = over ? THREE.MathUtils.clamp(dy / 2.5, -1, 1) : 0;
    hand.push = over ? THREE.MathUtils.clamp(touch.vx * 0.9, -10, 10) : 0;
    p.vx *= Math.exp(-dt * 12);
    p.vy *= Math.exp(-dt * 12);

    if (shared.mood !== s.mood) {
      s.mood = shared.mood;
      if (!reducedMotion) {
        const side = shared.answer % 2 ? -1 : 1;
        lanyard.kick(side * 6, 2);
        lanyard.twist(5);
        toys.cheer(lanyard.centre, 4 + shared.answer, shared.answer !== 1);
      }
    }
    // Quick clicks should not wind the badge up.
    while (lanyard.ahead(shared.turns) > 4.2 * Math.PI) shared.turns -= 2;
    lanyard.step(shared.awake ? dt : 0, hand, shared.turns, shared.answer, reducedMotion);
    if (shared.awake) toys.step(dt, touch, lanyard, lanyard.kick, reducedMotion);
    else toys.group.visible = false;
    if (shared.awake) toys.group.visible = true;

    const cursor = shared.held !== null ? 'grabbing' : p.inside && shared.hit(p.x, p.y) !== null ? 'grab' : '';
    if (cursor !== s.cursor) section.current!.style.cursor = s.cursor = cursor;
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#ffe2ad', 1.45]} />
      <directionalLight ref={light} color="#fff6e6" intensity={1.95} castShadow shadow-mapSize={[1024, 1024]} shadow-radius={6} shadow-normalBias={0.03}>
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 2, 34]} />
      </directionalLight>
      <mesh position={[0, 0, -1.3]} receiveShadow>
        <planeGeometry args={[80, 60]} />
        <shadowMaterial color="#8a4a00" opacity={0.3} />
      </mesh>
      <primitive object={world.lanyard.group} />
      <primitive object={world.toys.group} />
    </>
  );
}
