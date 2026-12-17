import { useState } from 'react'

const phrases = [
  '— between movements',
  '— the cinema of the quiet moment',
  '— five frames, slowed',
  '— Nocturne, MMXXVI',
  '— for the patient eye',
  '— made above a closed cinema',
]
const line = `${phrases.join('  · ')}  · `

export default function Marquee() {
  const [paused, setPaused] = useState(false)
  return (
    <section aria-label="Studio refrain" data-anim className="marquee-wrap relative py-16" data-paused={paused ? '' : undefined} style={{ borderTop: '1px solid rgba(244,242,255,0.1)', borderBottom: '1px solid rgba(244,242,255,0.1)' }}>
      <div aria-hidden="true" className="marquee-mask overflow-hidden">
        <div className="marquee whitespace-nowrap font-display text-7xl italic leading-none text-ink-strong md:text-9xl">
          <span>{line}</span>
          <span className="marquee-dup">{line}</span>
        </div>
      </div>
      <button
        type="button"
        aria-pressed={paused}
        aria-label="Pause marquee"
        onClick={() => setPaused((v) => !v)}
        className="marquee-toggle label absolute bottom-2 right-4 flex min-h-11 items-center border border-violet-core/50 px-4 !text-ink"
      >
        Pause
      </button>
    </section>
  )
}
