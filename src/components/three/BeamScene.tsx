import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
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
/**
 * Idle film advance: the strip drifts along its spline at this many gel frames per second (one frame
 * passes roughly every 8 s). Tune here. The pattern repeats every 5 frames, so `rest %= 5` is seamless.
 *
 * Written idle-budget exception: only while the hero is visible AND the tab is visible AND the film is
 * not paused AND reduced motion is off (then there is no canvas at all) the scene may render up to ~30
 * times per second. Every other case keeps the old budget: 0 off-screen, 0 with the tab hidden, 0 when
 * paused, 0 under reduced motion, and a resting hero with nothing moving schedules nothing.
 */
const ADVANCE = 0.12
/** Shared with the scheduler: true while any damped value is still moving. */
const sceneState = { busy: true, visible: true, paused: false, perfOff: false }
/** The idle advance runs only when every gate is open. */
const advanceOn = () => sceneState.visible && !document.hidden && !sceneState.paused && !sceneState.perfOff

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
uniform float uProgress, uK, uHoles, uIn, uBeam, uFocusAmt, uHalfTan, uTexMix;
uniform sampler2D uAtlas;
uniform vec2 uCover;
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
  // scene still: the window shows its cell of the atlas (cover-fitted), lit by the beam like projected celluloid
  vec2 cuv = 0.5 + (vec2((fx - 0.05) / 0.9, (y - 0.2) / 0.6) - 0.5) * uCover;
  cuv.x = clamp(cuv.x, 0.012, 0.988);
  vec3 tex = texture2D(uAtlas, vec2((float(idx) + cuv.x) / 5.0, cuv.y)).rgb;
  vec3 still = tex * (0.5 + 0.7 * L) * vig * scan;
  still = mix(still, still * gel * 1.5, 0.1);
  vec3 flatCol = gel * (0.3 + 1.0 * L) * vig * scan;
  col = mix(col, mix(flatCol, still, uTexMix), win);
  a = mix(a, mix(0.64 + 0.36 * L, 0.9 + 0.1 * L, uTexMix), win);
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

function Stage({ tier }: { tier: Tier }) {
  const high = tier === 'high'
  const { toWorld, comp, worldH } = useWorld()
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const viewport = useThree((s) => s.size)
  const t0 = useRef(performance.now())
  const rest = useRef(0)
  const slow = useRef({ t: 0, n: 0, bad: 0 })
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
    // the lit window of one cell is 0.9 cell long x 0.6 strip wide; cover-fit the 768 x 322 still into it
    const win = 1.5 * cellAspect
    const img = 768 / 322
    const cover: [number, number] = win < img ? [win / img, 1] : [1, img / win]
    return { geo, cover, holes: Math.max(2, Math.floor(cellAspect / 0.14)) }
  }, [toWorld, comp, worldH, high])

  const ribbonMat = useMemo(() => {
    const gels = [palette.gel1, palette.gel2, palette.gel3, palette.gel4, palette.gel5].map((h) => new THREE.Color(h))
    return new THREE.ShaderMaterial({
      vertexShader: ribbonVert,
      fragmentShader: ribbonFrag,
      uniforms: {
        uProgress: { value: 0 }, uK: { value: 5 }, uHoles: { value: 4 }, uIn: { value: 0 }, uBeam: { value: 1 }, uFocusAmt: { value: 0 }, uHalfTan: { value: 0.14 }, uTexMix: { value: 0 }, uAtlas: { value: null }, uCover: { value: new THREE.Vector2(1, 1) },
        uOrigin: { value: new THREE.Vector2() }, uDir: { value: new THREE.Vector2(1, 0) }, uFocusPos: { value: new THREE.Vector2(9, 9) },
        uGel: { value: gels }, uBase: { value: new THREE.Color(palette.violetSoft).multiplyScalar(0.55) },
      },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    })
  }, [])

  // The five scene stills as ONE texture (5 cells in a row). Until it arrives (or if it fails) the gel colours show.
  useEffect(() => {
    let dead = false
    new THREE.TextureLoader().load(
      '/scenes/strip-atlas.webp',
      (tex) => {
        if (dead) return tex.dispose()
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
        ribbonMat.uniforms.uAtlas.value = tex
        ribbonMat.uniforms.uTexMix.value = 1
        invalidate()
      },
      undefined,
      () => {},
    )
    return () => {
      dead = true
    }
  }, [gl, invalidate, ribbonMat])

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
    if (advanceOn()) {
      rest.current = (rest.current + dt * ADVANCE) % 5
      // performance guard: if most frames take > 50 ms over a 2 s window, stop the idle advance for the session.
      // Warm-up (shader compile) and gaps between renders (rawDt > 1 s) are ignored.
      if (performance.now() - t0.current > 2000 && rawDt < 1) {
        const w = slow.current
        w.n++
        w.t += rawDt
        if (rawDt > 0.05) w.bad++
        if (w.t >= 2) {
          if (w.n >= 8 && w.bad / w.n > 0.6) sceneState.perfOff = true
          w.t = w.n = w.bad = 0
        }
      }
    }
    u.uProgress.value = s.p * 0.6 * 5 + rest.current
    u.uIn.value = ease
    u.uBeam.value = beamI
    u.uHalfTan.value = Math.tan(comp.half)
    u.uOrigin.value.set(beam.o.x, beam.o.y)
    u.uDir.value.set(Math.cos(theta), Math.sin(theta))
    u.uHoles.value = ribbon.holes
    u.uCover.value.set(ribbon.cover[0], ribbon.cover[1])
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

/**
 * Calls invalidate() once per animation frame only while something moves. While the idle film advance is the
 * only thing moving it renders every other frame (~30 fps); a resting hero schedules nothing.
 */
function Scheduler({ visible, paused }: { visible: boolean; paused: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  const wakeRef = useRef<() => void>(() => {})
  useEffect(() => {
    sceneState.visible = visible
    sceneState.paused = paused
    wakeRef.current()
  }, [visible, paused])
  useEffect(() => {
    const start = performance.now()
    let raf = 0
    let tm = 0
    const tick = () => {
      raf = 0
      tm = 0
      if (document.hidden || !sceneState.visible) return
      const now = performance.now()
      if (now - start < 1400 || now - pointer.t < 700 || now - heroExit.t < 150 || sceneState.busy) {
        invalidate()
        raf = requestAnimationFrame(tick)
      } else if (advanceOn()) {
        invalidate()
        tm = window.setTimeout(tick, 33) // advance only: ~30 renders per second
      }
    }
    const wake = () => {
      if (!raf && !tm && !document.hidden && sceneState.visible) raf = requestAnimationFrame(tick)
    }
    wakeRef.current = wake
    const off = onSceneWake(wake)
    document.addEventListener('visibilitychange', wake)
    wake()
    return () => {
      off()
      document.removeEventListener('visibilitychange', wake)
      cancelAnimationFrame(raf)
      window.clearTimeout(tm)
    }
  }, [invalidate])
  return null
}

/**
 * Safety net: the poster is swapped for the canvas only after the canvas has really drawn, at the right size.
 * Anything else (no draw in ~1.5 s of visible time, size mismatch, lost context) keeps the poster, silently.
 */
function Guard({ wrap, onReady, onFail }: { wrap: React.RefObject<HTMLDivElement>; onReady: () => void; onFail: () => void }) {
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const frames = useRef(0)
  const ok = useRef(false)
  const failed = useRef(false)
  const fail = () => {
    if (failed.current) return
    failed.current = true
    ok.current = false
    onFail()
  }
  useFrame(() => {
    frames.current++
  })

  const sizeOk = () => {
    const el = gl.domElement
    const w = wrap.current
    if (!w) return false
    const pr = gl.getPixelRatio()
    return (
      Math.abs(el.clientWidth - w.clientWidth) <= 1 &&
      Math.abs(el.clientHeight - w.clientHeight) <= 1 &&
      Math.abs(el.width - el.clientWidth * pr) <= 2 &&
      Math.abs(el.height - el.clientHeight * pr) <= 2
    )
  }

  /** True when the canvas has real pixels at the ribbon: a downscaled readback of the drawing buffer. */
  const painted = () => {
    try {
      const el = gl.domElement
      const W = 96
      const H = Math.max(8, Math.round((W * el.height) / Math.max(1, el.width)))
      const c = document.createElement('canvas')
      c.width = W
      c.height = H
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return true // cannot verify: do not block on the verifier itself
      ctx.drawImage(el, 0, 0, W, H)
      const data = ctx.getImageData(0, 0, W, H).data
      const layout = layoutFor(size.width)
      const map = fit(layout, size.width, size.height)
      const pts = composition[layout].ribbon
      let hits = 0
      let tried = 0
      for (const f of [0.3, 0.5, 0.7]) {
        const [u, v] = pts[Math.round((pts.length - 1) * f)]
        const [sx, sy] = map(u, v)
        const cx = Math.round(sx * (W - 1))
        const cy = Math.round(sy * (H - 1))
        if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue // off-screen point proves nothing
        tried++
        let seen = false
        for (let dy = -2; dy <= 2 && !seen; dy++) {
          for (let dx = -2; dx <= 2 && !seen; dx++) {
            const x = cx + dx, y = cy + dy
            if (x >= 0 && y >= 0 && x < W && y < H && data[(y * W + x) * 4 + 3] > 24) seen = true
          }
        }
        if (seen) hits++
      }
      return tried === 0 || hits >= Math.min(2, tried)
    } catch {
      return true
    }
  }

  useEffect(() => {
    const el = gl.domElement
    const onLost = (e: Event) => {
      e.preventDefault()
      fail()
    }
    el.addEventListener('webglcontextlost', onLost)
    let timer = 0
    let last = performance.now()
    let visibleMs = 0
    const loop = () => {
      const now = performance.now()
      if (sceneState.visible && !document.hidden) visibleMs += now - last
      last = now
      if (failed.current) return
      if (frames.current >= 2 && sizeOk() && painted()) {
        ok.current = true
        onReady()
        return
      }
      if (visibleMs > 1500) return fail()
      timer = window.setTimeout(loop, 80)
    }
    loop()
    return () => {
      el.removeEventListener('webglcontextlost', onLost)
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // After a resize or orientation change: re-check once, nudge, and give up to the poster if it is still wrong.
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!ok.current) return
    const t = window.setTimeout(() => {
      if (sizeOk()) return
      invalidate()
      window.setTimeout(() => {
        if (!sizeOk()) fail()
      }, 250)
    }, 200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height])
  return null
}

export default function BeamScene({ onReady, onFail, paused }: { onReady: () => void; onFail: () => void; paused: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const visible = useOnScreen(wrap)
  const [tier] = useState(pickTier)
  const high = tier === 'high'

  useEffect(() => listenPointer(), [])

  return (
    <div ref={wrap} className="absolute inset-0">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(circle at 0% 0%, rgba(139,92,246,0.45) 0%, rgba(232,93,156,0.12) 22%, transparent 48%)' }} />
      <Canvas
        frameloop="demand"
        camera={{ position: [0, 0, CAM_Z], fov: FOV }}
        dpr={high ? [1, 1.5] : [1, 1.25]}
        gl={{ antialias: high, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: true }}
      >
        <Stage tier={tier} />
        <Scheduler visible={visible} paused={paused} />
        <Guard wrap={wrap} onReady={onReady} onFail={onFail} />
      </Canvas>
    </div>
  )
}
