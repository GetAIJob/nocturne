import { useEffect } from 'react'

/** Fixed progress rail (desktop): where you are in the screening. The numbers are written by Reel on strip scroll only. */
export default function ReelRail() {
  useEffect(() => {
    const root = document.documentElement
    let pastHero = false
    let atEnd = false
    const sync = () => root.toggleAttribute('data-reel-on', pastHero && !atEnd)
    const hero = new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting && e.boundingClientRect.bottom < 0; sync() })
    const end = new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; sync() }, { rootMargin: '0px 0px -30% 0px' })
    const view = new Set<Element>()
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? view.add(e.target) : view.delete(e.target)))
      root.toggleAttribute('data-reel-view', view.size > 0)
    })
    hero.observe(document.getElementById('top')!)
    end.observe(document.getElementById('contact')!)
    for (const id of ['scenes', 'featured']) watch.observe(document.getElementById(id)!)
    return () => {
      hero.disconnect()
      end.disconnect()
      watch.disconnect()
      root.removeAttribute('data-reel-on')
      root.removeAttribute('data-reel-view')
    }
  }, [])

  return (
    <div aria-hidden="true" className="reel-rail">
      <div className="label tabular-nums" data-reel-readout>SCENE 00/05 · 00:00</div>
      <div className="rail-track">
        <div className="rail-fill" data-reel-fill />
      </div>
    </div>
  )
}
