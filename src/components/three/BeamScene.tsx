import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { palette } from '@/lib/palette'
import { heroExit, onSceneWake, pointer, listenPointer } from '@/lib/pointer'
import { useOnScreen } from '@/lib/visibility'
import { composition, fit, layoutFor, viewBox } from '@/data/beam'

export type Tier = 'high' | 'mid'

/** Decided once: fine pointer, wide viewport, enough cores and a GPU with large textures. */
function pickTier(): Tier {
  if (import.meta.env.DEV) {
    const forced = new URLSearchParams(location.search).get('tier')
    if (forced === 'high' || forced === 'mid') return forced
  }
  const gl = document.createElement('canvas').getContext('webgl2')
  const big = !!gl && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 8192
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  const fine = matchMedia('(pointer: fine)').matches
  return big && fine && innerWidth >= 768 && (navigator.hardwareConcurrency ?? 8) > 4 ? 'high' : 'mid'
}

const FOV = 40
const CAM_Z = 5
/** Shared with the scheduler: true while any damped value is still moving. */
const sceneState = { busy: true }

/** Composition (u, v, depth) -> world position, with the same "slice" fit as the CSS poster. */
function useWorld() {
  const size = useThree((s) => s.size)
  return useMemo(() => {
    const layout = layoutFor(size.width)
    const map = fit(layout, size.width, size.height)
    const aspect = size.width / size.height
    const halfH0 = Math.tan((FOV / 2) * (Math.PI / 180)) * CAM_Z
    const toWorld = (u: number, v: number, z = 0) => {
      const [sx, sy] = map(u, v)
      const halfH = halfH0 * ((CAM_Z - z) / CAM_Z)
      return new THREE.Vector3((sx - 0.5) * 2 * halfH * aspect, (0.5 - sy) * 2 * halfH, z)
    }
    const [, vbH] = viewBox[layout]
    const unitY = (vbH * Math.max(size.width / viewBox[layout][0], size.height / vbH)) / size.height // vb height as screen fraction
    return { layout, toWorld, comp: composition[layout], worldH: 2 * halfH0 * unitY }
  }, [size.width, size.height])
}

const ribbonVert = /* glsl */ `
varying vec2 vUv; varying vec3 vWorld;
void main(){ vUv = uv; vWorld = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0); }`

const ribbonFrag = /* glsl */ `
precision highp float;
uniform float uProgress, uK, uHoles, uIn, uBeam, uFocusAmt, uHalfTan;
uniform vec2 uOrigin, uDir, uFocusPos;
uniform vec3 uGel[5];
uniform vec3 uBase;
varying vec2 vUv; varying vec3 vWorld;
void main(){
  float f = vUv.x * uK + uProgress;
  int idx = int(floor(mod(f, 5.0)));
  float fx = fract(f);
  float y = vUv.y;
  vec2 rel = vWorld.xy - uOrigin;
  float along = dot(rel, uDir);
  float perp = rel.x * uDir.y - rel.y * uDir.x;
  float cone = max(along, 0.0) * uHalfTan + 0.15;
  float lit = smoothstep(1.25, 0.2, abs(perp) / cone) * smoothstep(0.2, 1.2, along) * uBeam;
  float fo = uFocusAmt * smoothstep(1.1, 0.0, distance(vWorld.xy, uFocusPos));
  float L = clamp(lit + fo * 0.6, 0.0, 1.5);
  vec3 gel = uGel[idx];
  float perfBand = step(y, 0.15) + step(0.85, y);
  float hx = fract(fx * uHoles);
  float hy = min(y, 1.0 - y);
  float hole = perfBand * step(0.25, hx) * step(hx, 0.75) * step(0.04, hy) * step(hy, 0.12);
  float wx = smoothstep(0.05, 0.07, fx) * smoothstep(0.95, 0.93, fx);
  float wy = smoothstep(0.19, 0.21, y) * smoothstep(0.81, 0.79, y);
  float win = wx * wy;
  vec2 c = vec2((fx - 0.5) * 1.8, (y - 0.5) * 1.6);
  float vig = 1.0 - 0.45 * dot(c, c);
  float scan = 0.94 + 0.06 * sin(y * 220.0);
  vec3 col = uBase * (0.3 + 0.6 * L);
  float a = 0.4 + 0.4 * L;
  col = mix(col, gel * (0.3 + 1.0 * L) * vig * scan, win);
  a = mix(a, 0.64 + 0.36 * L, win);
  a *= 1.0 - hole * 0.85;
  float border = step(y, 0.03) + step(0.97, y);
  col = mix(col, uBase * (0.8 + 0.8 * L), border * 0.8);
  float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
  gl_FragColor = vec4(col, a * endFade * uIn);
  #include <colorspace_fragment>
}`

const beamVert = /* glsl */ `
varying float vAlong; varying vec3 vN; varying vec3 vV;
void main(){
  vAlong = 1.0 - uv.y;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`

const beamFrag = /* glsl */ `
precision highp float;
uniform vec3 uA, uB; uniform float uAlpha;
varying float vAlong; varying vec3 vN; varying vec3 vV;
void main(){
  float fres = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);
  float core = pow(1.0 - vAlong, 1.6);
  vec3 col = mix(uA, uB, smoothstep(0.0, 0.9, vAlong));
  gl_FragColor = vec4(col, fres * core * uAlpha);
  #include <colorspace_fragment>
}`

/** Seeded, so server and client agree and nothing calls Math.random at render. */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
}

function Stage({ tier, onReady }: { tier: Tier; onReady: () => void }) {
  const high = tier === 'high'
  const { toWorld, comp, worldH } = useWorld()
  const camera = useThree((s) => s.camera)
  const viewport = useThree((s) => s.size)
  const t0 = useRef(performance.now())
  const cur = useRef({ p: 0, px: 0, py: 0, focus: 0 })
  const ribbonGroup = useRef<THREE.Group>(null)
  const beamGroup = useRef<THREE.Group>(null)
  const motes = useRef<THREE.Points>(null)
  const lens = useRef<THREE.MeshBasicMaterial>(null)

  const beam = useMemo(() => {
    const o = toWorld(...comp.origin)
    const t = toWorld(...comp.target)
    const theta = Math.atan2(t.y - o.y, t.x - o.x)
    const L = 7.5
    const geo = new THREE.CylinderGeometry(0, L * Math.tan(comp.half), L, high ? 48 : 24, 1, true)
    geo.translate(0, -L / 2, 0)
    return { o, theta, geo, L }
  }, [toWorld, comp, high])

  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: beamVert,
        fragmentShader: beamFrag,
        uniforms: { uA: { value: new THREE.Color(palette.violetCore) }, uB: { value: new THREE.Color(palette.magenta) }, uAlpha: { value: 0 } },
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      }),
    [],
  )

  const ribbon = useMemo(() => {
    const pts = comp.ribbon.map(([u, v, z]) => toWorld(u, v, z))
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5)
    const seg = high ? 160 : 80
    const width = comp.width * worldH
    const pos: number[] = [], uv: number[] = [], idx: number[] = []
    const side = new THREE.Vector3(), q = new THREE.Quaternion()
    for (let i = 0; i <= seg; i++) {
      const t = i / seg
      const p = curve.getPointAt(t)
      const tan = curve.getTangentAt(t).normalize()
      side.crossVectors(tan, new THREE.Vector3(0, 0, 1)).normalize()
      q.setFromAxisAngle(tan, Math.sin(t * Math.PI * 2) * 0.5 + 0.18)
      side.applyQuaternion(q).multiplyScalar(width / 2)
      pos.push(p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z)
      uv.push(t, 0, t, 1)
      if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    const cellAspect = curve.getLength() / 5 / width
    return { geo, holes: Math.max(2, Math.floor(cellAspect / 0.14)) }
  }, [toWorld, comp, worldH, high])

  const ribbonMat = useMemo(() => {
    const gels = [palette.gel1, palette.gel2, palette.gel3, palette.gel4, palette.gel5].map((h) => new THREE.Color(h))
    return new THREE.ShaderMaterial({
      vertexShader: ribbonVert,
      fragmentShader: ribbonFrag,
      uniforms: {
        uProgress: { value: 0 }, uK: { value: 5 }, uHoles: { value: 4 }, uIn: { value: 0 }, uBeam: { value: 1 }, uFocusAmt: { value: 0 }, uHalfTan: { value: 0.14 },
        uOrigin: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(1, 0) }, uFocusPos: { value: new THREE.Vector2(9, 9) },
        uGel: { value: gels }, uBase: { value: new THREE.Color(palette.violetSoft).multiplyScalar(0.55) },
      },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    })
  }, [])

  const moteGeo = useMemo(() => {
    const r = rng(7)
    const n = high ? 90 : 40
    const p: number[] = []
    for (let i = 0; i < n; i++) {
      const along = 0.8 + r() * (beam.L * 0.75)
      const w = along * Math.tan(comp.half) * 0.9
      p.push((r() * 2 - 1) * w, -along, (r() - 0.5) * 0.8)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    return g
  }, [beam.L, comp.half, high])

  useEffect(() => {
    const id = requestAnimationFrame(onReady)
    return () => cancelAnimationFrame(id)
  }, [onReady])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = cur.current
    const k = (rate: number) => 1 - Math.exp(-dt * rate)
    const intro = Math.min(1, (performance.now() - t0.current) / 700)
    const ease = 1 - Math.pow(1 - intro, 3)
    s.p += (heroExit.value - s.p) * k(10)
    const fx = high ? pointer.nx : 0
    const fy = high ? pointer.ny : 0
    s.px += (fx - s.px) * k(6)
    s.py += (fy - s.py) * k(6)
    pointer.speed *= Math.exp(-dt * 4)
    const active = high ? Math.min(1, pointer.speed * 2 + (performance.now() - pointer.t < 700 ? 0.3 : 0)) : 0
    s.focus += (active - s.focus) * k(5)

    camera.position.z = CAM_Z + 1.2 * s.p
    const bg = beamGroup.current!
    const theta = beam.theta + s.px * 0.035
    bg.rotation.z = theta + Math.PI / 2
    const beamI = (1 - 0.65 * s.p) * ease
    beamMat.uniforms.uAlpha.value = (high ? 0.5 : 0.42) * beamI
    motes.current!.position.y = -s.p * 0.5

    const rg = ribbonGroup.current!
    rg.rotation.z = 0.6 * s.p * 0.5
    rg.position.set(s.px * 0.25, s.py * 0.18, 0)
    const u = ribbonMat.uniforms
    u.uProgress.value = s.p * 0.6 * 5
    u.uIn.value = ease
    u.uBeam.value = beamI
    u.uHalfTan.value = Math.tan(comp.half)
    u.uOrigin.value.set(beam.o.x, beam.o.y)
    u.uDir.value.set(Math.cos(theta), Math.sin(theta))
    u.uHoles.value = ribbon.holes
    u.uFocusAmt.value = s.focus * 0.8
    u.uFocusPos.value.set(s.px * 1.82 * (viewport.width / viewport.height), s.py * 1.82)
    if (lens.current) lens.current.color.setScalar((1.2 + pointer.speed * 1.2) * ease + 0.0001)

    sceneState.busy =
      intro < 1 || Math.abs(heroExit.value - s.p) > 4e-4 || Math.abs(fx - s.px) > 5e-4 || Math.abs(fy - s.py) > 5e-4 || pointer.speed > 4e-3 || Math.abs(active - s.focus) > 4e-3
  })

  const hide = import.meta.env.DEV ? new URLSearchParams(location.search).get('hide') ?? '' : ''
  return (
    <>
      <group ref={beamGroup} position={beam.o}>
        {!hide.includes('beam') && <mesh geometry={beam.geo} material={beamMat} frustumCulled={false} />}
        <points ref={motes} geometry={moteGeo} frustumCulled={false} visible={!hide.includes('motes')}>
          <pointsMaterial color={palette.violetSoft} size={0.028} sizeAttenuation transparent opacity={0.7} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </points>
      </group>
      <mesh position={beam.o}>
        <sphereGeometry args={[0.06, 20, 14]} />
        <meshBasicMaterial ref={lens} color={palette.ink} toneMapped={false} />
      </mesh>
      <group ref={ribbonGroup} visible={!hide.includes('ribbon')}>
        <mesh geometry={ribbon.geo} material={ribbonMat} frustumCulled={false} />
      </group>
    </>
  )
}

/** Calls invalidate() once per animation frame only while something moves; a resting hero schedules nothing. */
function Scheduler({ visible }: { visible: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  const vis = useRef(visible)
  const wakeRef = useRef<() => void>(() => {})
  useEffect(() => {
    vis.current = visible
    if (visible) wakeRef.current()
  }, [visible])
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    const tick = () => {
      raf = 0
      if (document.hidden || !vis.current) return
      invalidate()
      const now = performance.now()
      if (now - start < 1400 || now - pointer.t < 700 || now - heroExit.t < 150 || sceneState.busy) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!raf && !document.hidden && vis.current) raf = requestAnimationFrame(tick)
    }
    wakeRef.current = wake
    const off = onSceneWake(wake)
    document.addEventListener('visibilitychange', wake)
    wake()
    return () => {
      off()
      document.removeEventListener('visibilitychange', wake)
      cancelAnimationFrame(raf)
    }
  }, [invalidate])
  return null
}

export default function BeamScene({ onReady }: { onReady: () => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(wrap)
  const [tier] = useState(pickTier)
  const [generation, setGeneration] = useState(0)
  const high = tier === 'high'

  useEffect(() => listenPointer(), [])

  return (
    <div ref={wrap} className="absolute inset-0">
      {!high && <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 0% 0%, rgba(139,92,246,0.45) 0%, rgba(232,93,156,0.12) 22%, transparent 48%)' }} />}
      <Canvas
        key={generation}
        frameloop="demand"
        camera={{ position: [0, 0, CAM_Z], fov: FOV }}
        dpr={high ? [1, 1.5] : [1, 1.25]}
        gl={{ antialias: high, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault())
          gl.domElement.addEventListener('webglcontextrestored', () => setGeneration((g) => g + 1))
        }}
      >
        {high && <color attach="background" args={[palette.bg]} />}
        <Stage tier={tier} onReady={onReady} />
        <Scheduler visible={visible} />
        {/* static props only: never mutate postprocessing effects through refs */}
        {high && (
          <EffectComposer>
            <Bloom intensity={0.7} luminanceThreshold={0.2} luminanceSmoothing={0.85} mipmapBlur />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  )
}
