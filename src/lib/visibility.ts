import { useEffect, useState, type RefObject } from 'react'

/** False when the element is less than 10% on screen or the tab is hidden. */
export function useOnScreen(ref: RefObject<Element>): boolean {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    let inView = true
    const sync = () => setVisible(inView && !document.hidden)
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.intersectionRatio >= 0.1
        sync()
      },
      { threshold: [0, 0.1] },
    )
    io.observe(ref.current!)
    document.addEventListener('visibilitychange', sync)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [ref])
  return visible
}
