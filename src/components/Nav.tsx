import { useCallback, useEffect, useRef, useState } from 'react'
import { lockScroll, unlockScroll } from '@/lib/scroll'

const links = [
  { href: '#manifesto', label: 'Manifesto' },
  { href: '#scenes', label: 'Scenes' },
  { href: '#atelier', label: 'Atelier' },
  { href: '#contact', label: 'Write' },
]

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const sentinel = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const sheet = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setScrolled(!e.isIntersecting))
    io.observe(sentinel.current!)
    return () => io.disconnect()
  }, [])

  const close = useCallback(() => setOpen(false), [])

  useEffect(() => {
    if (!open) return
    const behind = document.querySelectorAll('#main, #about-build, #site-footer, #brand, #cta-pill, .gs-demo-bar, .skip-link, .reel-readout-m')
    behind.forEach((el) => el.setAttribute('inert', ''))
    lockScroll()
    const trigger = button.current!
    const items = () => [trigger, ...sheet.current!.querySelectorAll<HTMLElement>('a')]
    items()[1]?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return close()
      if (e.key !== 'Tab') return
      const all = items()
      const i = all.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus()
    }
    const wide = window.matchMedia('(min-width: 768px)')
    document.addEventListener('keydown', onKey)
    wide.addEventListener('change', close)
    window.addEventListener('hashchange', close)
    return () => {
      document.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', close)
      window.removeEventListener('hashchange', close)
      behind.forEach((el) => el.removeAttribute('inert'))
      unlockScroll()
      trigger.focus({ preventScroll: true })
    }
  }, [open, close])

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-20 w-px" />
      <header className="fixed inset-x-0 top-0 z-50">
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-300 ${scrolled && !open ? 'opacity-100 backdrop-blur-md' : 'opacity-0'}`}
          style={{ background: 'linear-gradient(to bottom, rgba(6,7,15,0.94) 0%, rgba(6,7,15,0.82) 65%, rgba(6,7,15,0) 100%)' }}
        />
        <div className="relative flex items-center justify-between gap-4 px-6 pb-4 md:px-8 lg:px-14" style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}>
          <a id="brand" href="#top" className="flex min-h-11 min-w-11 items-baseline gap-3 self-center">
            <span className="font-display text-2xl italic leading-8 text-ink">Nocturne</span>
            <span className="label hidden !text-ink-strong lg:inline">/ Vol. I</span>
          </a>

          <span aria-hidden="true" className="label reel-readout-m ml-auto whitespace-nowrap tabular-nums md:hidden" data-reel-readout>
            SCENE 00/05 · 00:00
          </span>

          <nav aria-label="Primary" className="label hidden items-center gap-6 !text-ink-strong md:flex lg:gap-10">
            {links.slice(0, 3).map((l) => (
              <a key={l.href} href={l.href} className="draw-underline py-2">{l.label}</a>
            ))}
            <a href="#contact" className="flex min-h-11 items-center border border-violet-core px-5 !text-ink">Write</a>
            <span className="text-violet"><span className="dot" aria-hidden="true" />Live</span>
          </nav>

          <button
            ref={button}
            type="button"
            className="flex h-11 w-11 flex-none flex-col items-center justify-center gap-1.5 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span className={`h-px w-6 bg-ink transition-transform ${open ? 'translate-y-[3.5px] rotate-45' : ''}`} />
            <span className={`h-px w-6 bg-ink transition-transform ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`} />
          </button>
        </div>
      </header>

      <div
        id="mobile-nav"
        ref={sheet}
        hidden={!open}
        className="fixed inset-0 z-[48] overflow-y-auto bg-bg md:hidden"
        style={{ padding: 'calc(env(safe-area-inset-top) + 6rem) calc(env(safe-area-inset-right) + 1.5rem) calc(env(safe-area-inset-bottom) + 2rem) calc(env(safe-area-inset-left) + 1.5rem)' }}
        onClick={(e) => { if (e.target === e.currentTarget) close() }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72" style={{ background: 'radial-gradient(ellipse at 0% 0%, rgba(139,92,246,0.3), transparent 70%)' }} />
        <nav aria-label="Mobile" className="relative border-t border-ink/15">
          {links.map((l, i) => (
            <a key={l.href} href={l.href} onClick={close} className="flex min-h-16 items-baseline justify-between border-b border-ink/15 py-4">
              <span className="font-display text-5xl italic text-ink">{l.label}</span>
              <span aria-hidden="true" className="label">0{i + 1}</span>
            </a>
          ))}
        </nav>
      </div>
    </>
  )
}
