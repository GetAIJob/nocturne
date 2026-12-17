import { useEffect, useRef, type PointerEvent } from 'react'
import { usePrefersReducedMotion } from '@/lib/media'

const studio = 'We are two — a writer and a colourist — working from a north-facing room above a closed cinema. Most of our work is unmade. The work below is the small part of it that is.'

const facts: [string, string][] = [
  ['Founded', 'MMXXIV'],
  ['Practice', 'Two hands'],
  ['Located', 'North-facing room'],
  ['Available', 'By commission'],
]

export default function Atelier() {
  const panel = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()
  const st = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0, last: 0 })

  const loop = () => {
    const s = st.current
    s.raf = 0
    const p = panel.current
    if (!p) return
    s.x += (s.tx - s.x) * 0.2
    s.y += (s.ty - s.y) * 0.2
    p.style.setProperty('--mx', `${s.x.toFixed(1)}px`)
    p.style.setProperty('--my', `${s.y.toFixed(1)}px`)
    // runs only while the light moves and for 500 ms after the last pointer event
    if (performance.now() - s.last < 500 || Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > 0.5) s.raf = requestAnimationFrame(loop)
  }
  const aim = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return
    const r = e.currentTarget.getBoundingClientRect()
    const s = st.current
    s.tx = e.clientX - r.left
    s.ty = e.clientY - r.top
    s.last = performance.now()
    if (!s.raf) {
      if (s.x === 0 && s.y === 0) { s.x = s.tx; s.y = s.ty }
      s.raf = requestAnimationFrame(loop)
    }
  }
  useEffect(() => () => cancelAnimationFrame(st.current.raf), [])

  return (
    <section id="atelier" aria-labelledby="atelier-title" className="relative px-6 py-36 md:px-14 md:py-44">
      <div className="mx-auto max-w-[88rem]">
        <div className="label mb-16 md:mb-20">§ 04 — Atelier</div>

        <div className="grid grid-cols-12 gap-6 lg:gap-12">
          <div className="col-span-12 min-w-0 lg:col-span-5">
            <h2 id="atelier-title" data-reveal className="mb-8 font-display text-5xl leading-[0.92] tracking-[-0.04em] text-ink md:text-6xl lg:text-7xl">
              On the <span className="italic">studio,</span> and what <span className="italic">it cannot show.</span>
            </h2>
            <p className="max-w-md font-display text-lg leading-relaxed text-ink-strong md:text-xl">
              There is a paragraph below. Move the light across it, or read it in the dark; it is the same paragraph. The rest of the studio remains in the dark, where it has always preferred to be.
            </p>
            <dl className="mt-10 grid max-w-md grid-cols-2 gap-6">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="label mb-2">{k}</dt>
                  <dd className={`font-display text-xl ${k === 'Available' ? 'text-violet' : 'text-ink'}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="col-span-12 min-w-0 lg:col-span-7">
            <div
              ref={panel}
              data-cursor
              data-reveal
              onPointerMove={(e) => e.pointerType !== 'touch' && aim(e)}
              onPointerDown={aim}
              className="studio-panel min-h-[26rem] md:aspect-[5/4]"
            >
              <div aria-hidden="true" className="studio-light" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(244,242,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(244,242,255,0.04) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
              <div className="relative flex h-full flex-col justify-center p-8 md:p-14">
                <div className="label mb-6 !text-violet-soft">// studio notes</div>
                <p className="max-w-[36rem] font-display text-2xl leading-[1.4] text-ink md:text-3xl lg:text-4xl">{studio}</p>
                <div className="mt-8 font-display text-base italic text-violet-soft">— signed, the studio</div>
                <div className="hint-fine label mt-6">Move the light</div>
              </div>
            </div>
            <div className="label mt-4">Plate XII — A projector focus · MMXXVI</div>
          </div>
        </div>
      </div>
    </section>
  )
}
