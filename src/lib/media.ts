import { useCallback, useSyncExternalStore } from 'react'

export const REDUCED = '(prefers-reduced-motion: reduce)'
export const FINE = '(hover: hover) and (pointer: fine)'

/** Live media query; `false` on the server and during hydration. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false)
}

export const usePrefersReducedMotion = () => useMediaQuery(REDUCED)
