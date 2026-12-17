import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import Arrow from './Arrow'
import { clock, scenes, totalSeconds } from '@/data/scenes'
import { usePrefersReducedMotion } from '@/lib/media'

const n = scenes.length

/** Elapsed film time and scene number for a strip position f (0 = first frame centred, 1 = last). Honest: real durations. */
function readout(f: number) {
  const x = Math.min(1, Math.max(0, f)) * n
  const k = Math.min(n - 1, Math.floor(x))
  const sec = x >= n ? totalSeconds : scenes[k].start + (x - k) * scenes[k].seconds
  return { scene: Math.min(n, Math.floor(x) + 1), sec }
}

export default function Reel() {
  const strip = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(0)
  const reduced = usePrefersReducedMotion()
  const reducedRef = useRef(false)
  reducedRef.current = reduced

  const goTo = useCallback((i: number) => {
    const s = strip.current!
    const el = s.children[Math.min(n - 1, Math.max(0, i))] as HTMLElement
    s.scrollTo({ left: el.offsetLeft - (s.clientWidth - el.offsetWidth) / 2, behavior: reducedRef.current ? 'auto' : 'smooth' })
  }, [])

  // Active frame: IntersectionObserver (no scroll listener for this).
  useEffect(() => {
    const s = strip.current!
    const ratios = new Map<Element, number>()
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => ratios.set(e.target, e.intersectionRatio))
        let best = -1, bestR = 0.6
        ;[...s.children].forEach((c, i) => {
          const r = ratios.get(c) ?? 0
          if (r >= bestR) { best = i; bestR = r }
        })
        if (best >= 0) setActive(best)
      },
      { root: s, threshold: [0, 0.6, 0.8, 1] },
    )
    ;[...s.children].forEach((c) => io.observe(c))
    return () => io.disconnect()
  }, [])

  // Readout + rail fill + tilt: one rAF-throttled scroll handler, quiet 150 ms after the last event.
  useEffect(() => {
    const s = strip.current!
    let raf = 0, last = s.scrollLeft, lastT = performance.now(), settle = 0
    const paint = () => {
      raf = 0
      const max = s.scrollWidth - s.clientWidth
      const f = max > 0 ? s.scrollLeft / max : 0
      const r = readout(f)
      const text = `SCENE ${String(r.scene).padStart(2, '0')}/05 · ${clock(r.sec)}`
      document.querySelectorAll('[data-reel-readout]').forEach((el) => { if (el.textContent !== text) el.textContent = text })
      document.querySelectorAll<HTMLElement>('[data-reel-fill]').forEach((el) => { el.style.transform = `scaleY(${(r.sec / totalSeconds).toFixed(4)})` })
      if (!reducedRef.current) {
        const now = performance.now()
        const v = (s.scrollLeft - last) / Math.max(1, now - lastT)
        last = s.scrollLeft
        lastT = now
        s.style.setProperty('--tilt', `${Math.max(-6, Math.min(6, v * -4)).toFixed(2)}deg`)
        window.clearTimeout(settle)
        settle = window.setTimeout(() => s.style.setProperty('--tilt', '0deg'), 120)
      }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint) }
    s.addEventListener('scroll', onScroll, { passive: true })
    const io = new IntersectionObserver(([e]) => e.isIntersecting && onScroll())
    io.observe(s)
    return () => {
      s.removeEventListener('scroll', onScroll)
      io.disconnect()
      cancelAnimationFrame(raf)
      window.clearTimeout(settle)
    }
  }, [])

  const onKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const to = e.key === 'ArrowRight' ? active + 1 : e.key === 'ArrowLeft' ? active - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1
    if (to < 0) return
    e.preventDefault()
    goTo(to)
  }

  // Mouse drag-to-scroll (touch and trackpads scroll natively).
  const drag = useRef<{ x: number; left: number } | null>(null)
  const onDown = (e: PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { x: e.clientX, left: strip.current!.scrollLeft }
  }
  const onMove = (e: PointerEvent<HTMLUListElement>) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 4 && !strip.current!.classList.contains('dragging')) {
      strip.current!.classList.add('dragging')
      strip.current!.setPointerCapture(e.pointerId)
    }
    if (strip.current!.classList.contains('dragging')) strip.current!.scrollLeft = d.left - dx
  }
  const onUp = () => {
    const s = strip.current!
    if (drag.current && s.classList.contains('dragging')) {
      s.classList.remove('dragging')
      const centre = s.scrollLeft + s.clientWidth / 2
      let best = 0, bd = Infinity
      ;[...s.children].forEach((c, i) => {
        const el = c as HTMLElement
        const dist = Math.abs(el.offsetLeft + el.offsetWidth / 2 - centre)
        if (dist < bd) { bd = dist; best = i }
      })
      goTo(best)
    }
    drag.current = null
  }

  const btn = (dir: -1 | 1) => {
    const to = active + dir
    const disabled = to < 0 || to >= n
    return (
      <button
        type="button"
        className="reel-btn"
        aria-label={dir < 0 ? 'Previous scene' : 'Next scene'}
        aria-controls="reel-strip"
        aria-disabled={disabled}
        onClick={() => !disabled && goTo(to)}
      >
        <Arrow d={dir < 0 ? 'left' : 'right'} className="" />
      </button>
    )
  }

  return (
    <section id="scenes" aria-labelledby="reel-title" className="relative overflow-clip">
      <div aria-hidden="true" className="film-band" />
      <div aria-hidden="true" className="pointer-events-none absolute right-6 top-24 select-none font-display text-[14rem] italic leading-[0.78] md:text-[22rem]" style={{ color: 'rgba(157,141,241,0.06)' }}>I</div>

      <div className="relative mx-auto max-w-[88rem] px-6 pb-4 pt-20 md:px-14 md:pt-28">
        <div className="flex items-start justify-between gap-6">
          <div className="label">§ 02 — The Reel</div>
          <div className="flex gap-3">
            {btn(-1)}
            {btn(1)}
          </div>
        </div>
        <h2 id="reel-title" className="mb-6 mt-8 font-display text-6xl leading-[0.88] tracking-[-0.03em] text-ink md:text-8xl lg:text-[8rem]">
          Five <span className="italic text-beam">scenes,</span>
          <br />
          projected.
        </h2>
        <p className="max-w-[34rem] font-display text-xl leading-relaxed text-ink-strong md:text-2xl">
          Swipe, drag or use the arrows — each frame holds for as long as the eye does.
        </p>
      </div>

      <ul
        ref={strip}
        id="reel-strip"
        role="list"
        tabIndex={0}
        aria-label="The reel: five scenes"
        className="reel-strip relative"
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {scenes.map((s, i) => (
          <li key={s.id} className="frame" data-cursor aria-current={active === i ? 'true' : undefined} style={{ '--gel': s.gel } as CSSProperties}>
            <div aria-hidden="true" className="frame-num font-display">{s.number}</div>
            <div className="relative z-10 max-w-[44rem]">
              <div className="label mb-6 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span style={{ color: s.gel }}>Scene · {s.number}</span>
                <span aria-hidden="true">·</span>
                <span>{s.duration}</span>
                <span aria-hidden="true">·</span>
                <span>{s.palette}</span>
              </div>
              <h3 className="mb-6 font-display text-5xl italic leading-[0.9] tracking-[-0.03em] text-ink md:text-6xl lg:text-7xl">{s.title}</h3>
              <p className="mb-6 font-display text-lg italic text-ink-strong md:text-xl">{s.setting}</p>
              <p className="max-w-[40rem] font-display text-xl leading-[1.5] text-ink-body md:text-2xl">{s.excerpt}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="relative flex flex-col items-center gap-6 px-6 pb-24 md:pb-32">
        <div className="flex items-center">
          {scenes.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="reel-dot"
              aria-label={`Go to scene ${s.number}`}
              aria-current={active === i ? 'true' : undefined}
              style={{ '--gel': s.gel } as CSSProperties}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
        <a href="#contact" className="cta cta-ghost">
          Write to the projector
          <Arrow d="right" className="" />
        </a>
      </div>
    </section>
  )
}
