import { useRef } from 'react'
import { useGsapMedia } from '@/lib/gsap'

const paragraphs = [
  'The corner booth faces the street, framed by rain running down the glass in slow, uneven tracks. Across the wet asphalt, a broken neon sign hums in cobalt blue, casting long reflections across the chrome trim of the table.',
  'For nearly two minutes the frame holds completely still. Two white ceramic mugs sit opposite one another. From the mug on the left, a thin ribbon of steam rises and disappears into the cool air; the mug on the right has already gone skin-cold, a faint ring of black coffee dried along the rim. Behind the counter, the kitchen door swings open on a wedge, spilling a square of harsh fluorescent light onto the checkered floor, though no one steps through.',
  'When a passing car finally sweeps its headlights across the window, the booth is empty—and the reflection in the dark glass shows only the rain.',
]

const slate: [string, string][] = [
  ['Setting', 'Roadside diner interior'],
  ['Lens', '40mm anamorphic'],
  ['Stock', 'Kodak Vision3 500T'],
  ['Cut', 'Long-take, locked tripod'],
]

export default function FeaturedScene() {
  const section = useRef<HTMLElement>(null)
  const block = useRef<HTMLDivElement>(null)
  const numeral = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)

  // Scroll transforms: title block drift, watermark numeral rise, glow breathing. Reverted under reduced motion.
  useGsapMedia(true, '(prefers-reduced-motion: no-preference)', ({ gsap }) => {
    const st = { trigger: section.current, start: 'top bottom', end: 'bottom top', scrub: true }
    gsap.fromTo(block.current, { yPercent: 3 }, { yPercent: -3, ease: 'none', scrollTrigger: st })
    gsap.fromTo(numeral.current, { yPercent: 0 }, { yPercent: -30, ease: 'none', scrollTrigger: st })
    gsap.timeline({ scrollTrigger: st }).fromTo(glow.current, { opacity: 0.2 }, { opacity: 1, ease: 'none', duration: 1 }).to(glow.current, { opacity: 0.2, ease: 'none', duration: 1 })
  })

  return (
    <section
      ref={section}
      id="featured"
      aria-labelledby="featured-title"
      className="relative min-h-screen overflow-clip px-6 py-36 md:px-14 md:py-44"
      style={{ background: 'linear-gradient(180deg, #06070F 0%, #0D0F1C 50%, #06070F 100%)' }}
    >
      <div ref={glow} aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ opacity: 0.6 }}>
        <div className="absolute left-1/2 top-1/2 h-[80vw] w-[80vw] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.14) 0%, transparent 60%)' }} />
      </div>
      <div ref={numeral} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex select-none justify-center font-display italic">
        <span style={{ fontSize: '60vw', lineHeight: 0.78, color: 'rgba(157,141,241,0.05)', letterSpacing: '-0.06em' }}>03</span>
      </div>

      <div className="relative z-10 mx-auto max-w-[80rem]">
        <div className="label mb-16 flex items-baseline justify-between">
          <span>§ 03 — Featured scene</span>
          <span>01:54 · slowest cut</span>
        </div>

        <div ref={block} className="mb-24 grid grid-cols-12 gap-6 md:mb-32">
          <div className="col-span-12 md:col-span-3">
            <div className="label mb-4 !text-violet">Scene · 03</div>
            <h2 id="featured-title" className="font-display text-5xl leading-[0.9] tracking-[-0.04em] text-ink md:text-6xl">
              Last call <span className="italic">at the diner.</span>
            </h2>
            <p className="mt-6 font-display text-lg italic text-ink-strong">“A booth by the window at 3:00 AM. Two mugs sit untouched on the table—one still faintly steaming, the other cold.”</p>
          </div>

          <div className="col-span-12 md:col-span-7 md:col-start-6">
            <div className="gate relative px-1 py-1">
              <span aria-hidden="true" className="bracket tl" />
              <span aria-hidden="true" className="bracket tr" />
              <span aria-hidden="true" className="bracket bl" />
              <span aria-hidden="true" className="bracket br" />
              {paragraphs.map((p, i) => (
                <p
                  key={i}
                  data-reveal
                  className={`mb-8 font-display text-xl leading-[1.5] text-ink-body last:mb-0 md:text-2xl ${i === 0 ? 'drop-cap' : ''}`}
                  style={{ '--rd': `${0.06 * i}s` } as React.CSSProperties}
                >
                  {p}
                </p>
              ))}
            </div>
          </div>
        </div>

        <dl className="slate mt-20 grid grid-cols-2 gap-8 border-t pt-10 md:grid-cols-4" style={{ borderColor: 'rgba(244,242,255,0.1)' }}>
          {slate.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
