import { useRef } from 'react'
import { useGsapMedia } from '@/lib/gsap'

const text = 'Cinema is not the action. Cinema is the breath taken before the action, and the second of stillness after. We collect those breaths. The pages that follow are five of them.'

export default function Manifesto() {
  const para = useRef<HTMLParagraphElement>(null)

  // The sentence is ONE text node in the HTML. After mount the words are split for a scroll-in stagger; reverted on cleanup.
  useGsapMedia(true, '(prefers-reduced-motion: no-preference)', ({ gsap }) => {
    const p = para.current!
    if (p.getBoundingClientRect().top < window.innerHeight * 0.85) return
    p.textContent = ''
    text.split(' ').forEach((w, i, all) => {
      const s = document.createElement('span')
      s.textContent = w
      s.style.display = 'inline-block'
      p.append(s)
      if (i < all.length - 1) p.append(' ')
    })
    const spans = p.querySelectorAll('span')
    gsap.set(spans, { opacity: 0, y: 14 })
    const tween = gsap.to(spans, { opacity: 1, y: 0, duration: 0.5, stagger: 0.035, ease: 'power2.out', scrollTrigger: { trigger: p, start: 'top 80%', once: true } })
    return () => {
      tween.scrollTrigger?.kill()
      tween.kill()
      p.textContent = text
    }
  })

  return (
    <section id="manifesto" aria-labelledby="manifesto-title" className="relative px-6 py-36 md:px-14 md:py-52">
      <div aria-hidden="true" className="absolute left-1/2 top-0 h-20 w-px -translate-x-1/2" style={{ background: 'linear-gradient(to bottom, transparent, rgba(244,242,255,0.2))' }} />

      <div className="mx-auto max-w-[80rem]">
        <div className="label mb-16 flex items-baseline justify-between md:mb-20">
          <h2 id="manifesto-title" className="label !m-0 !font-normal">§ 01 — Manifesto</h2>
          <span className="hidden md:inline">For the patient eye</span>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="relative col-span-12 md:col-span-3">
            <div aria-hidden="true" data-reveal className="font-display text-[14rem] italic leading-[0.8] tracking-[-0.06em] text-violet md:text-[20rem]" style={{ '--ry': '0px' } as React.CSSProperties}>
              C
            </div>
            <div className="label absolute left-28 top-2 md:left-44">The first frame</div>
          </div>

          <div className="col-span-12 mt-8 md:col-span-8 md:col-start-5 md:mt-6">
            <p ref={para} className="font-display text-2xl leading-[1.35] text-ink md:text-3xl lg:text-4xl">{text}</p>
            <div className="mt-14 flex items-center gap-6">
              <div aria-hidden="true" className="hairline flex-1" />
              <span className="font-display text-base italic text-ink-strong">— N. Studio, Anno MMXXVI</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
