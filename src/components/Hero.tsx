import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties } from 'react'
import ErrorBoundary from './ErrorBoundary'
import Poster from './Poster'
import Arrow from './Arrow'
import { useGsapMedia } from '@/lib/gsap'
import { usePrefersReducedMotion } from '@/lib/media'
import { heroExit, wakeScene } from '@/lib/pointer'

const BeamScene = lazy(() => import('./three/BeamScene'))

const delay = (s: number) => ({ '--rd': `${s}s` }) as CSSProperties

/** three r163+ needs WebGL2. Without it the poster stays and nothing is logged. */
const hasWebGL = () => {
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!gl
}

/** True once the page has loaded and the main thread is idle (and motion is allowed). */
function useIdleAfterLoad(enabled: boolean) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!enabled) {
      setReady(false)
      return
    }
    let idle = 0
    let timer = 0
    const done = () => setReady(hasWebGL())
    const go = () => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(done, { timeout: 1500 })
      else timer = window.setTimeout(done, 200)
    }
    if (document.readyState === 'complete') go()
    else window.addEventListener('load', go, { once: true })
    return () => {
      window.removeEventListener('load', go)
      if (idle) window.cancelIdleCallback(idle)
      window.clearTimeout(timer)
    }
  }, [enabled])
  return ready
}

export default function Hero() {
  const section = useRef<HTMLElement>(null)
  const reduced = usePrefersReducedMotion()
  const ready = useIdleAfterLoad(!reduced)
  const [live, setLive] = useState(false)
  const [failed, setFailed] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (!ready) setLive(false)
  }, [ready])

  useGsapMedia(!reduced, '(prefers-reduced-motion: no-preference)', ({ ScrollTrigger }) => {
    const write = (p: number) => {
      heroExit.value = p
      heroExit.t = performance.now()
      section.current?.style.setProperty('--hp', p.toFixed(3))
      wakeScene()
    }
    ScrollTrigger.create({ trigger: section.current, start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => write(s.progress) })
    return () => write(0)
  })

  return (
    <section ref={section} id="top" aria-labelledby="hero-title" data-anim className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-clip">
      {/* stage: a CSS/SVG poster first (no layout shift), the canvas is added after first paint */}
      <div aria-hidden="true" className="hero-stage" data-live={live ? '' : undefined}>
        <div className="absolute inset-0 beam-in">
          <div className="stage-ground" />
          <Poster />
          <div className="canvas-wrap">
            {ready && !failed && (
              <ErrorBoundary onError={() => setFailed(true)}>
                <Suspense fallback={null}>
                  <BeamScene
                    paused={paused}
                    onReady={() => setLive(true)}
                    onFail={() => {
                      setLive(false)
                      setFailed(true)
                    }}
                  />
                </Suspense>
              </ErrorBoundary>
            )}
          </div>
        </div>
        <div className="vig-edge" />
        <div className="beam-flicker" />
        <div className="film-grain" />
      </div>

      {/* corners (md and up): the film-slate frame of the shot */}
      <div data-frame-safe className="label hidden md:block corner-top absolute z-10 top-28 left-14">
        <div>Nocturne · MMXXVI</div>
        <div className="mt-1">Vol. I — V scenes</div>
      </div>
      <div data-frame-safe className="label hidden md:block corner-top absolute z-10 top-28 right-14 text-right">
        <div>Now playing</div>
        <div className="mt-1 text-violet"><span className="dot" aria-hidden="true" />Reel I/I</div>
      </div>
      <div data-frame-safe className="label hidden md:block absolute z-10 left-14" style={{ bottom: 'max(56px, calc(env(safe-area-inset-bottom) + 44px))' }}>
        <div>Edited in</div>
        <div className="mt-1 text-ink-strong">32mm · 24fps</div>
      </div>
      <div data-frame-safe className="label hidden md:block absolute z-10 right-14 text-right" style={{ bottom: 'max(56px, calc(env(safe-area-inset-bottom) + 44px))' }}>
        <div>Total runtime</div>
        <div className="mt-1 text-ink-strong">06:31 · slow</div>
      </div>

      <div className="hero-copy relative z-10 px-6 pt-28 pb-[calc(max(16px,env(safe-area-inset-bottom))+56px)] sm:px-10 md:pb-40 lg:px-[6vw]">
        <p data-frame-safe className="rise label !text-ink-strong mb-5 short:mb-3 md:whitespace-nowrap" style={delay(0.1)}>
          — A cinema of quiet moments —
        </p>
        <h1 id="hero-title" data-frame-safe className="wordmark drift inline-block font-display leading-[0.9] tracking-[-0.03em]" style={{ fontSize: 'clamp(56px, 11vw, 112px)' }}>
          Nocturne
        </h1>
        <p data-frame-safe className="rise mt-5 max-w-md font-display text-xl italic text-ink-strong md:text-2xl short:mt-3" style={delay(0.15)}>
          Five frames from films <span className="text-violet">that never were.</span>
        </p>
        <div className="rise mt-7 flex flex-wrap items-center gap-3 short:mt-4" style={delay(0.2)}>
          <a href="#scenes" data-hero-cta data-frame-safe className="cta">
            Enter the screening
            <Arrow d="down" className="" />
          </a>
          {/* always laid out (no layout shift when the canvas goes live); hidden and unfocusable until then */}
          <button type="button" data-frame-safe className="film-toggle" aria-pressed={paused} style={{ visibility: live && !failed ? 'visible' : 'hidden' }} onClick={() => setPaused((v) => !v)}>
            {paused ? 'Play film' : 'Pause film'}
          </button>
        </div>
        <div aria-hidden="true" className="mt-8 hidden h-10 w-px md:block" style={{ background: 'linear-gradient(to bottom, var(--color-violet), transparent)' }} />
        {/* below 768 px the four corners become two static rows in the flow */}
        <div className="label mt-6 flex flex-col gap-3 md:hidden">
          <div data-frame-safe>
            Now playing · <span className="text-violet"><span className="dot" aria-hidden="true" />Reel I/I</span>
          </div>
          <div data-frame-safe>
            <span className="whitespace-nowrap">Edited in 32mm · 24fps</span> · <span className="whitespace-nowrap">Total runtime 06:31 · slow</span>
          </div>
        </div>
      </div>
    </section>
  )
}
