import { useEffect } from 'react'
import Cursor from '@/components/Cursor'
import Nav from '@/components/Nav'
import Hero from '@/components/Hero'
import Manifesto from '@/components/Manifesto'
import Reel from '@/components/Reel'
import ReelRail from '@/components/ReelRail'
import FeaturedScene from '@/components/FeaturedScene'
import Atelier from '@/components/Atelier'
import Marquee from '@/components/Marquee'
import Closing from '@/components/Closing'
import AboutBuild from '@/components/AboutBuild'
import Footer from '@/components/Footer'
import CtaPill from '@/components/CtaPill'
import { FINE, useMediaQuery, usePrefersReducedMotion } from '@/lib/media'
import { useRevealAndPause } from '@/lib/reveal'
import { startSmoothScroll } from '@/lib/scroll'

export default function App() {
  const fine = useMediaQuery(FINE)
  const reduced = usePrefersReducedMotion()
  useRevealAndPause()
  useEffect(() => (fine && !reduced ? startSmoothScroll() : undefined), [fine, reduced])

  return (
    <div className="relative">
      <a href="#main" className="skip-link">Skip to content</a>
      <Cursor />
      <Nav />
      <main id="main" tabIndex={-1} className="relative outline-none">
        <Hero />
        <Manifesto />
        <Reel />
        <FeaturedScene />
        <Atelier />
        <Marquee />
        <Closing />
      </main>
      <AboutBuild />
      <Footer />
      <CtaPill />
      <ReelRail />
    </div>
  )
}
