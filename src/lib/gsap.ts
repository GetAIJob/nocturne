import { useEffect } from 'react'
import type { gsap as Gsap } from 'gsap'
import type { ScrollTrigger as ST } from 'gsap/ScrollTrigger'

type ST_ = typeof import('gsap/ScrollTrigger').ScrollTrigger
type Libs = { gsap: typeof Gsap; ScrollTrigger: typeof ST }
let libs: Promise<Libs> | null = null

/** Puts gsap.ticker to sleep ~800 ms after the last input once no tween is playing; any input wakes it. */
function sleepWhenIdle(gsap: typeof Gsap, ST: ST_) {
  let timer = 0
  let parked = false
  const rest = () => {
    if (gsap.globalTimeline.getChildren(true, true, true).some((t) => t.isActive())) timer = window.setTimeout(rest, 400)
    else {
      gsap.ticker.sleep()
      // ScrollTrigger keeps an internal rAF loop (iOS bug fix) alive while enabled; park it too.
      ST.disable(false, false)
      parked = true
    }
  }
  const wake = (e?: Event) => {
    if (parked) {
      parked = false
      ST.enable()
      if (e?.type === 'resize') ST.refresh()
      else ST.update()
    }
    gsap.ticker.wake()
    window.clearTimeout(timer)
    timer = window.setTimeout(rest, 800)
  }
  for (const e of ['scroll', 'wheel', 'resize', 'pointerdown', 'keydown']) window.addEventListener(e, wake, { capture: true, passive: true })
  wake()
}

/** GSAP is loaded after mount, and never under reduced motion (no ticker, no rAF). */
export function loadGsap(): Promise<Libs> {
  libs ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, s]) => {
    g.gsap.registerPlugin(s.ScrollTrigger)
    document.fonts.ready.then(() => s.ScrollTrigger.refresh())
    sleepWhenIdle(g.gsap, s.ScrollTrigger)
    return { gsap: g.gsap, ScrollTrigger: s.ScrollTrigger }
  })
  return libs
}

/** Runs `setup` inside gsap.matchMedia(query); everything is reverted on cleanup or query change. */
export function useGsapMedia(enabled: boolean, query: string, setup: (libs: Libs) => void | (() => void)) {
  useEffect(() => {
    // Read the query directly: during hydration the hook still reports the server value (false).
    if (!enabled || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let dead = false
    let revert: (() => void) | undefined
    loadGsap().then((l) => {
      if (dead) return
      const mm = l.gsap.matchMedia()
      mm.add(query, () => setup(l))
      l.ScrollTrigger.sort()
      l.ScrollTrigger.refresh()
      revert = () => mm.revert()
    })
    return () => {
      dead = true
      revert?.()
    }
    // setup only closes over refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, query])
}
