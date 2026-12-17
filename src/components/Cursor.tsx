import { useEffect, useRef } from 'react'
import { FINE, useMediaQuery, usePrefersReducedMotion } from '@/lib/media'

const css = `
.cursor-dot, .cursor-ring { position: fixed; top: 0; left: 0; pointer-events: none; z-index: 9999; opacity: 0; }
html.has-custom-cursor .cursor-dot, html.has-custom-cursor .cursor-ring { opacity: 1; }
.cursor-dot { width: 6px; height: 6px; background: #9D8DF1; border-radius: 50%; box-shadow: 0 0 10px rgba(157,141,241,.6); }
.cursor-ring { width: 36px; height: 36px; border: 1px solid rgba(157,141,241,.55); border-radius: 50%; transition: width .28s cubic-bezier(.16,1,.3,1), height .28s cubic-bezier(.16,1,.3,1), border-color .28s, background .28s; }
.cursor-grow { width: 64px; height: 64px; margin: -14px 0 0 -14px; border-color: rgba(197,188,245,.9); background: rgba(157,141,241,.08); }
`

function CursorLayer() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let x = 0, y = 0, rx = 0, ry = 0, raf = 0, last = 0
    const root = document.documentElement
    // The loop runs only while the pointer moved recently or the ring is still catching up.
    const tick = (now: number) => {
      rx += (x - rx) * 0.16
      ry += (y - ry) * 0.16
      ringRef.current!.style.transform = `translate(${rx - 18}px, ${ry - 18}px)`
      raf = now - last < 400 || Math.abs(x - rx) + Math.abs(y - ry) > 0.5 ? requestAnimationFrame(tick) : 0
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      x = e.clientX
      y = e.clientY
      last = performance.now()
      if (!root.classList.contains('has-custom-cursor')) {
        rx = x
        ry = y
        root.classList.add('has-custom-cursor')
      }
      dotRef.current!.style.transform = `translate(${x - 3}px, ${y - 3}px)`
      if (!raf) raf = requestAnimationFrame(tick)
    }
    // delegated: also covers nodes added later
    const onOver = (e: PointerEvent) =>
      ringRef.current!.classList.toggle('cursor-grow', !!(e.target as Element).closest?.('a, button, [data-cursor]'))

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      root.classList.remove('has-custom-cursor')
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
    }
  }, [])

  return (
    <>
      <style>{css}</style>
      <div ref={ringRef} aria-hidden="true" className="cursor-ring" />
      <div ref={dotRef} aria-hidden="true" className="cursor-dot" />
    </>
  )
}

/** Fine pointers on desktop with motion allowed; otherwise the native cursor stays. */
export default function Cursor() {
  const fine = useMediaQuery(FINE)
  const reduced = usePrefersReducedMotion()
  const wide = useMediaQuery('(min-width: 1024px)')
  return fine && wide && !reduced ? <CursorLayer /> : null
}
