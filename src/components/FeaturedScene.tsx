import { useRef } from 'react'
import { useGsapMedia } from '@/lib/gsap'

const paragraphs = [
  'Two figures sit on opposite sides of a long, mirrored bar. Each is the only person in the other’s sightline. They have ordered the same drink without realising it.',
  'For two minutes neither speaks. The reflection does not perfectly agree with the room — when one figure raises a glass, the reflection of the other appears to set theirs down. The bartender, polishing a glass, sees nothing of this and is the only one who hears the ice settle.',
  'When the second figure finally looks up, the first has already left. The drink is still full. The bartender, reaching to clear it, finds it warm.',
]

const slate: [string, string][] = [
  ['Setting', 'Bar interior'],
  ['Lens', '40mm anamorphic'],
  ['Stock', 'Fuji 250D'],
  ['Cut', 'Long-take, single shot'],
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
          <span>02:04 · slowest cut</span>
        </div>

        <div ref={block} className="mb-24 grid grid-cols-12 gap-6 md:mb-32">
          <div className="col-span-12 md:col-span-3">
            <div className="label mb-4 !text-violet">Scene · 03</div>
            <h2 id="featured-title" className="font-display text-5xl leading-[0.9] tracking-[-0.04em] text-ink md:text-6xl">
              Glass <span className="italic">against glass.</span>
            </h2>
            <p className="mt-6 font-display text-lg italic text-ink-strong">“A bar. A reflection that disagrees with what is in front of it.”</p>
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
