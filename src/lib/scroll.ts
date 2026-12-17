import { loadGsap } from './gsap'

type LenisLike = { stop(): void; start(): void }
let active: LenisLike | null = null

export const lockScroll = () => {
  document.documentElement.style.overflow = 'hidden'
  active?.stop()
}
export const unlockScroll = () => {
  document.documentElement.style.overflow = ''
  active?.start()
}

/** Smooth wheel scrolling driven by gsap.ticker, detached ~600 ms after the last input (no idle rAF). */
export function startSmoothScroll(): () => void {
  let dead = false
  let stop: (() => void) | undefined
  Promise.all([import('lenis'), loadGsap()]).then(([{ default: Lenis }, { gsap, ScrollTrigger }]) => {
    if (dead) return
    const lenis = new Lenis({ lerp: 0.14, smoothWheel: true, anchors: { duration: 0.8 } })
    active = lenis
    lenis.on('scroll', ScrollTrigger.update)
    let running = false
    let last = 0
    const tick = () => {
      const now = performance.now()
      lenis.raf(now)
      if (now - last > 600 && lenis.isScrolling !== 'smooth') {
        running = false
        gsap.ticker.remove(tick)
        gsap.ticker.lagSmoothing(500, 33)
      }
    }
    const wake = () => {
      last = performance.now()
      if (running) return
      running = true
      lenis.raf(last) // reset the clock so the first frame after sleep does not jump
      gsap.ticker.lagSmoothing(0)
      gsap.ticker.add(tick)
    }
    const events = ['wheel', 'keydown', 'click', 'scroll'] as const
    events.forEach((e) => window.addEventListener(e, wake, { capture: true, passive: true }))
    stop = () => {
      events.forEach((e) => window.removeEventListener(e, wake, { capture: true }))
      gsap.ticker.remove(tick)
      lenis.destroy()
      active = null
    }
  })
  return () => {
    dead = true
    stop?.()
  }
}
