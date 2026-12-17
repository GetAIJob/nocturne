import { useEffect, useState } from 'react'

/**
 * Mobile call to action above the Demo Bar. Without JS it stays a plain "Enter the screening" link.
 * Hidden while the hero's own button, the closing section or the menu is in play.
 */
export default function CtaPill() {
  const [reached, setReached] = useState(false)
  const [atContact, setAtContact] = useState(false)
  const [atHero, setAtHero] = useState(true)

  useEffect(() => {
    // Huge top margin: #scenes keeps "intersecting" once passed, even after a jump.
    const passed = new IntersectionObserver(([e]) => setReached(e.isIntersecting), { rootMargin: '100000px 0px -50% 0px' })
    const contact = new IntersectionObserver(([e]) => setAtContact(e.isIntersecting), { rootMargin: '-2px 0px' })
    const hero = new IntersectionObserver(([e]) => setAtHero(e.isIntersecting), { rootMargin: '-2px 0px' })
    passed.observe(document.getElementById('scenes')!)
    contact.observe(document.getElementById('contact')!)
    hero.observe(document.querySelector('[data-hero-cta]')!)
    return () => {
      passed.disconnect()
      contact.disconnect()
      hero.disconnect()
    }
  }, [])

  return (
    <nav aria-label="Quick link">
      <a
        id="cta-pill"
        href={reached ? '#contact' : '#scenes'}
        hidden={atContact || atHero}
        className="fixed left-1/2 z-[44] flex min-h-11 -translate-x-1/2 items-center whitespace-nowrap rounded-full border border-violet-core bg-bg/95 px-6 label !text-ink md:hidden [&[hidden]]:hidden"
        style={{ bottom: 'calc(max(16px, env(safe-area-inset-bottom)) + 44px)', boxShadow: '0 0 20px rgba(139,92,246,.35)' }}
      >
        {reached ? 'Write to the projector' : 'Enter the screening'}
      </a>
    </nav>
  )
}
