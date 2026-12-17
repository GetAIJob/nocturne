import { useEffect } from 'react'

/** One observer for [data-reveal] (once) and one for [data-anim] (pause infinite CSS animations off-screen). */
export function useRevealAndPause() {
  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('data-app', '')
    const reveal = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.setAttribute('data-in', '')
          reveal.unobserve(e.target)
        }),
      { rootMargin: '0px 0px -10% 0px' },
    )
    const pause = new IntersectionObserver((entries) =>
      entries.forEach((e) => e.target.toggleAttribute('data-offscreen', !e.isIntersecting)),
    )
    const hidden = () => root.toggleAttribute('data-hidden', document.hidden)
    document.addEventListener('visibilitychange', hidden)
    hidden()
    document.querySelectorAll('[data-reveal]').forEach((el) => reveal.observe(el))
    document.querySelectorAll('[data-anim]').forEach((el) => pause.observe(el))
    return () => {
      reveal.disconnect()
      pause.disconnect()
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
}
