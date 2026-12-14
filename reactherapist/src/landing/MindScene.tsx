import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { MotionValue } from 'framer-motion';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

/**
 * A particle field that tells the story as the visitor scrolls:
 *   0 → chaos (scattered, restless)        "o caos"
 *   1 → a held, listening sphere            "a escuta"
 *   2 → flowing threads (a torus knot)      "as conexões"
 *   3 → a calm, breathing horizon           "o equilíbrio"
 */

const COUNT = typeof window !== 'undefined' && window.innerWidth < 768 ? 4200 : 8000;

function buildGeometry() {
  const chaos = new Float32Array(COUNT * 3);
  const sphere = new Float32Array(COUNT * 3);
  const knot = new Float32Array(COUNT * 3);
  const horizon = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < COUNT; i++) {
    const i3 = i * 3;
    seed[i] = Math.random();

    // Chaos: clumpy cloud
    const r = 2.5 + Math.pow(Math.random(), 0.6) * 5.5;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    chaos[i3] = r * Math.sin(ph) * Math.cos(th) * 1.4;
    chaos[i3 + 1] = r * Math.cos(ph) * 0.9;
    chaos[i3 + 2] = r * Math.sin(ph) * Math.sin(th);

    // Fibonacci sphere
    const y = 1 - (i / (COUNT - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const t = golden * i;
    const R = 2.3 + (Math.random() - 0.5) * 0.08;
    sphere[i3] = Math.cos(t) * rad * R;
    sphere[i3 + 1] = y * R;
    sphere[i3 + 2] = Math.sin(t) * rad * R;

    // Torus knot (p=2, q=3) with a soft tube
    const u = (i / COUNT) * Math.PI * 2 * 1;
    const p = 2,
      q = 3;
    const kr = 1.6 + 0.7 * Math.cos(q * u);
    const tube = 0.22 * Math.sqrt(Math.random());
    const ta = Math.random() * Math.PI * 2;
    knot[i3] = kr * Math.cos(p * u) + Math.cos(ta) * tube;
    knot[i3 + 1] = 0.7 * Math.sin(q * u) * 1.6 + Math.sin(ta) * tube;
    knot[i3 + 2] = kr * Math.sin(p * u) + Math.sin(ta) * tube * 0.6;

    // Horizon: concentric rings on a gentle plane
    const ring = Math.floor(Math.pow(Math.random(), 1.3) * 22);
    const hr = 0.45 + ring * 0.17 + Math.random() * 0.04;
    const ha = Math.random() * Math.PI * 2;
    horizon[i3] = Math.cos(ha) * hr;
    horizon[i3 + 1] = -0.6;
    horizon[i3 + 2] = Math.sin(ha) * hr;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(chaos, 3));
  g.setAttribute('aSphere', new THREE.BufferAttribute(sphere, 3));
  g.setAttribute('aKnot', new THREE.BufferAttribute(knot, 3));
  g.setAttribute('aHorizon', new THREE.BufferAttribute(horizon, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  return g;
}

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;
  attribute vec3 aSphere;
  attribute vec3 aKnot;
  attribute vec3 aHorizon;
  attribute float aSeed;
  varying float vSeed;
  varying float vStage;
  varying float vDepth;

  // Ashima simplex noise (MIT)
  vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
  vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
  float snoise(vec3 v){
    const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
    vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
    vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
    vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
    i=mod289(i);
    vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
    float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
    vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
    vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
    vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
    vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
    vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
    vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
    vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
    p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
    vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
    return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
  }

  void main(){
    // Each particle travels with a slight personal delay → organic morphs.
    float p = clamp(uProgress - aSeed * 0.18 + 0.09, 0.0, 3.0);
    float s1 = smoothstep(0.0, 1.0, p);
    float s2 = smoothstep(1.0, 2.0, p);
    float s3 = smoothstep(2.0, 3.0, p);

    vec3 pos = mix(position, aSphere, s1);
    pos = mix(pos, aKnot, s2);
    pos = mix(pos, aHorizon, s3);

    // Restlessness fades as the story calms down.
    float agitation = mix(1.0, 0.12, s1) * (1.0 - s3 * 0.6);
    float t = uTime * (0.25 + agitation * 0.35);
    vec3 n = vec3(
      snoise(pos * 0.45 + vec3(t, 0.0, 0.0)),
      snoise(pos * 0.45 + vec3(0.0, t, 7.1)),
      snoise(pos * 0.45 + vec3(3.3, 0.0, t))
    );
    pos += n * agitation * 0.9;

    // Breathing sphere / waving horizon
    pos *= 1.0 + sin(uTime * 0.9) * 0.025 * s1 * (1.0 - s2);
    float d = length(pos.xz);
    pos.y += s3 * sin(d * 2.2 - uTime * 1.1) * 0.12;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = (14.0 + aSeed * 22.0) * mix(1.0, 0.75, s3);
    gl_PointSize = size * uPixelRatio / -mv.z;
    vSeed = aSeed;
    vStage = p;
    vDepth = -mv.z;
  }
`;

const fragment = /* glsl */ `
  varying float vSeed;
  varying float vStage;
  varying float vDepth;
  void main(){
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float glow = smoothstep(0.5, 0.0, d);
    glow = pow(glow, 1.8);

    vec3 ember = vec3(1.0, 0.62, 0.43);
    vec3 lilac = vec3(0.66, 0.55, 1.0);
    vec3 aqua  = vec3(0.25, 0.85, 0.78);
    vec3 mint  = vec3(0.62, 0.96, 0.88);

    vec3 a = mix(ember, lilac, smoothstep(0.0, 1.2, vStage));
    a = mix(a, aqua, smoothstep(1.2, 2.2, vStage));
    a = mix(a, mint, smoothstep(2.4, 3.0, vStage));
    vec3 col = mix(a, vec3(1.0), vSeed * 0.25);

    float fade = smoothstep(18.0, 4.0, vDepth);
    gl_FragColor = vec4(col, glow * (0.35 + vSeed * 0.65) * fade);
  }
`;

function Particles({ progress, reduced }: { progress: MotionValue<number>; reduced: boolean }) {
  const geometry = useMemo(buildGeometry, []);
  const group = useRef<THREE.Group>(null);
  const { gl } = useThree();
  // Own the material so frame updates hit the uniforms the GPU actually reads.
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { uTime: { value: 0 }, uProgress: { value: 0 }, uPixelRatio: { value: Math.min(gl.getPixelRatio(), 2) * 1.6 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [gl],
  );
  const uniforms = material.uniforms;

  useFrame((state, delta) => {
    const target = progress.get() * 3;
    uniforms.uProgress.value = THREE.MathUtils.damp(uniforms.uProgress.value, target, 3.2, delta);
    if (!reduced) uniforms.uTime.value += delta;
    if (group.current) {
      const p = uniforms.uProgress.value;
      group.current.rotation.y += delta * (reduced ? 0 : 0.06 + Math.max(0, 1 - p) * 0.05);
      // Tilt the horizon toward the camera at the end
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, p > 2 ? 0.42 : 0.12, 2, delta);
      // Slide away from the chapter card (cards alternate left/right)
      const raw = progress.get();
      const side = raw <= 0.001 ? 0 : Math.min(3, Math.floor(raw * 4)) % 2 === 0 ? 1 : -1;
      const wide = state.size.width >= 768 ? 1.7 : 0;
      group.current.position.x = THREE.MathUtils.damp(group.current.position.x, side * wide, 2.2, delta);
      // Pointer parallax
      const { x, y } = state.pointer;
      state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, x * 0.6, 2, delta);
      state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, y * 0.4, 2, delta);
      state.camera.lookAt(0, 0, 0);
    }
  });

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} />
    </group>
  );
}

export default function MindScene({ progress }: { progress: MotionValue<number> }) {
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <Canvas
      camera={{ position: [0, 0, 8.5], fov: 50 }}
      dpr={[1, 2]}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      aria-hidden
    >
      <Particles progress={progress} reduced={reduced} />
    </Canvas>
  );
}
