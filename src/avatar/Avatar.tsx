import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, type ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
// The mesh stores positions inside the sheet: these two always change together, under one new number.
import sheetUrl from './textures/avatar-v3.webp';
import meshUrl from './textures/avatar-v3.bin?url';
import { JOINTS, NECK, Rig, type Mood } from './rig';

export type { Mood };

const vertexShader = /* glsl */ `
  // head weight, place along the hair chain, mix to the neighbour chain, first chain (-1: none)
  attribute vec4 rigA;
  // eyelid travel (on the head: how far the skin follows the gaze), gaze (-1: eyelid), shawl sway
  attribute vec3 rigB;
  uniform vec3 bones[${4 * JOINTS}];
  uniform vec2 joints[${4 * JOINTS}];
  uniform vec3 head;    // yaw, pitch, roll
  uniform vec4 pose;    // bend, twist, squash, hop
  uniform vec4 more;    // breath, rise, sway, blink
  uniform vec2 gaze;
  varying vec2 vUv;
  varying float vHeight;

  vec3 turned(vec3 p, float w) {
    vec3 pivot = vec3(${NECK.map((v) => v.toFixed(1)).join(', ')});
    vec3 q = p - pivot, a = head * w;
    q.xz = vec2(q.x * cos(a.x) + q.z * sin(a.x), -q.x * sin(a.x) + q.z * cos(a.x));
    q.yz = vec2(q.y * cos(a.y) - q.z * sin(a.y), q.y * sin(a.y) + q.z * cos(a.y));
    q.xy = vec2(q.x * cos(a.z) + q.y * sin(a.z), -q.x * sin(a.z) + q.y * cos(a.z));
    q.x += a.x * 30.0;
    return q + pivot;
  }

  vec2 bone(vec2 p, int j, vec2 r) {
    vec3 b = bones[j];
    vec2 d = p - r;
    return b.xy + vec2(d.x * cos(b.z) - d.y * sin(b.z), d.x * sin(b.z) + d.y * cos(b.z));
  }

  vec2 lock(vec2 p, float s, int first) {
    int i = int(clamp(floor(s), 0.0, ${(JOINTS - 2).toFixed(1)}));
    float f = smoothstep(0.0, 1.0, s - float(i));
    int j = first * ${JOINTS} + i;
    return mix(bone(p, j, joints[j]), bone(p, j + 1, joints[j + 1]), f);
  }

  vec3 body(vec3 p) {
    float k = pose.y * smoothstep(0.0, 900.0, p.y);
    p.xz = vec2(p.x * cos(k) + (p.z - 20.0) * sin(k), -p.x * sin(k) + (p.z - 20.0) * cos(k) + 20.0);
    float chest = (p.y - 800.0) / 330.0;
    p.x *= 1.0 + pose.z * 0.7 + more.x * 0.007 * exp(-chest * chest);
    p.y = p.y * (1.0 - pose.z) + pose.w * smoothstep(0.0, 750.0, p.y) + more.x * 7.0 * smoothstep(350.0, 800.0, p.y);
    float a = pose.x * p.y / 1568.0;
    return vec3(p.x * cos(a) + pose.x * p.y * p.y / 3136.0, p.y - p.x * sin(a), p.z);
  }

  void main() {
    vUv = uv;
    vec3 p = position * 1568.0;
    bool lid = rigB.y < -0.5;
    if (lid) p.y -= rigB.x * (1.0 - more.w);
    else p.xy += gaze * rigB.y + vec2(0.0, clamp(gaze.y * 0.9, -4.5, 1.5) * rigB.x);

    p.x += more.z * rigB.z;

    vec3 q = turned(p, rigA.x);
    if (rigA.w > -0.5 && rigA.y > 0.0) {
      int first = int(rigA.w + 0.5);
      vec2 h = mix(lock(p.xy, rigA.y, first), lock(p.xy, rigA.y, first + 1), rigA.z);
      q.xy = mix(q.xy, h, smoothstep(0.0, 1.0, rigA.y));
    }
    q = body(q);
    q.y += more.y;
    vHeight = q.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q / 1568.0, 1.0);
    if (lid && more.w < 0.03) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 tint;
  uniform float rising;
  varying vec2 vUv;
  varying float vHeight;
  void main() {
    if (rising > 0.5 && vHeight < 0.0) discard;
    vec4 c = texture2D(map, vUv);
    if (c.a < 0.004) discard;
    gl_FragColor = vec4(c.rgb * tint, c.a);
    #include <colorspace_fragment>
  }
`;

function readMesh(data: ArrayBuffer) {
  const [n, m] = new Uint32Array(data, 0, 2);
  const raw = new Int16Array(data, 8, n * 12);
  const position = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const a = new Float32Array(n * 4);
  const b = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = i * 12;
    position[i * 3] = (raw[r] / 8 - 544) / 1568;
    position[i * 3 + 1] = (1568 - raw[r + 1] / 8) / 1568;
    position[i * 3 + 2] = raw[r + 2] / 64 / 1568;
    uv[i * 2] = raw[r + 3] / 32767;
    uv[i * 2 + 1] = 1 - raw[r + 4] / 32767;
    for (let k = 0; k < 4; k++) a[i * 4 + k] = raw[r + 5 + k] / 4096;
    b[i * 3] = raw[r + 9] / 64;
    b[i * 3 + 1] = raw[r + 10] / 4096;
    b[i * 3 + 2] = raw[r + 11] / 4096;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('rigA', new THREE.BufferAttribute(a, 4));
  g.setAttribute('rigB', new THREE.BufferAttribute(b, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(data, 8 + n * 24, m), 1));
  return g;
}

// One pointer listener for every avatar on the page.
const pointer = { x: 0, y: 0, at: -1e9 };
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.at = performance.now();
    },
    { passive: true },
  );
}

type Props = Omit<ThreeElements['group'], 'children'> & {
  mood?: Mood;
  /** Shows the picture exactly as drawn, without any movement. */
  still?: boolean;
  /** Tints the figure to suit a scene. White at 1 leaves the picture's own colours. */
  light?: { color?: THREE.ColorRepresentation; intensity?: number };
  onTap?: () => void;
};

const face = new THREE.Vector3();

/** Warda's own cartoon picture as a movable figure: 1 unit tall, standing on its origin, facing +z. */
export function Avatar({ mood = 'idle', still = false, light, onTap, ...group }: Props) {
  const sheet = useLoader(THREE.TextureLoader, sheetUrl);
  const data = useLoader(THREE.FileLoader, meshUrl, (l) => l.setResponseType('arraybuffer')) as ArrayBuffer;
  const mesh = useRef<THREE.Mesh>(null!);
  const look = useRef({ x: 0, y: 0 });

  const { rig, geometry, material } = useMemo(() => {
    sheet.colorSpace = THREE.SRGBColorSpace;
    sheet.anisotropy = 4;
    const rig = new Rig();
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        map: { value: sheet },
        bones: { value: rig.bones },
        joints: { value: rig.joints },
        head: { value: new THREE.Vector3() },
        pose: { value: new THREE.Vector4() },
        more: { value: new THREE.Vector4() },
        gaze: { value: new THREE.Vector2() },
        tint: { value: new THREE.Color(1, 1, 1) },
        rising: { value: 0 },
      },
    });
    return { rig, material, geometry: readMesh(data) };
  }, [sheet, data]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useEffect(() => {
    if (still) rig.settle();
    else rig.setMood(mood);
  }, [rig, mood, still]);

  const color = light?.color ?? '#ffffff';
  const intensity = light?.intensity ?? 1;
  useEffect(() => {
    (material.uniforms.tint.value as THREE.Color).set(color).multiplyScalar(intensity);
  }, [material, color, intensity]);

  useFrame(({ camera, gl }, delta) => {
    if (!still) {
      const m = mesh.current.matrixWorld;
      // From the face, not from the middle of the window, so the eyes meet the pointer.
      let target: typeof look.current | null = null;
      if (performance.now() - pointer.at < 4000) {
        const box = gl.domElement.getBoundingClientRect();
        face.set(-0.045, 0.82, 0.06).applyMatrix4(m).project(camera);
        const x = pointer.x - (box.left + (face.x * 0.5 + 0.5) * box.width);
        const y = box.top + (0.5 - face.y * 0.5) * box.height - pointer.y;
        const reach = Math.max(260, Math.min(window.innerWidth, 1100) * 0.36);
        target = look.current;
        target.x = Math.tanh(x / reach);
        target.y = Math.tanh(y / reach);
      }
      rig.update(delta, target);
    }
    const u = material.uniforms;
    u.head.value.set(rig.head.yaw, rig.head.pitch, rig.head.roll);
    u.pose.value.set(rig.pose.bend, rig.pose.twist, rig.pose.squash, rig.pose.hop);
    u.more.value.set(rig.pose.breath, rig.pose.rise, rig.sway, rig.blink);
    u.gaze.value.set(rig.gaze.x * (rig.gaze.x < 0 ? 13 : 10), rig.gaze.y * 5);
    u.rising.value = rig.pose.rise < -0.5 ? 1 : 0;
  });

  return (
    <group {...group}>
      <mesh
        ref={mesh}
        geometry={geometry}
        material={material}
        frustumCulled={false}
        onClick={
          onTap &&
          ((e) => {
            e.stopPropagation();
            if (!still) rig.hop(0.8);
            onTap();
          })
        }
      />
    </group>
  );
}
