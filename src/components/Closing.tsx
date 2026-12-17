import Arrow from './Arrow'

export default function Closing() {
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative overflow-clip px-6 py-36 md:px-14 md:py-52">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 70%, rgba(139,92,246,0.14) 0%, rgba(232,93,156,0.04) 40%, transparent 65%)' }} />

      <div className="relative z-10 mx-auto max-w-[80rem]">
        <div className="label mb-20 flex items-baseline justify-between md:mb-24">
          <span>§ 05 — End credits</span>
          <span>Towards a beginning</span>
        </div>

        <div data-reveal className="text-center">
          <p className="mb-10 font-display text-2xl leading-relaxed text-ink-strong md:text-3xl">
            For commissions, conversations,
            <br />
            or to be sent the next reel —
          </p>
          <h2 id="contact-title" className="font-display text-6xl leading-[0.92] tracking-[-0.04em] text-ink md:text-8xl lg:text-[9rem]">
            <span className="italic text-beam">write</span> to the projector.
          </h2>
        </div>

        <div data-reveal className="mt-20 flex flex-col items-center gap-4" style={{ '--rd': '0.08s' } as React.CSSProperties}>
          <a href="https://risesitelab.com/#contact" target="_blank" rel="noopener" data-cursor className="cta !min-h-[56px] !px-8 !text-base !tracking-[0.12em]">
            <span className="font-display text-2xl normal-case tracking-normal md:text-3xl">Contact the studio</span>
            <Arrow d="out" className="" />
          </a>
        </div>

        <div aria-hidden="true" className="mt-28 flex flex-col items-center gap-4">
          <div className="hairline w-32" />
          <div className="text-beam font-display text-3xl italic">N</div>
          <div className="label">End of Reel I · Vol. I</div>
        </div>
      </div>
    </section>
  )
}
