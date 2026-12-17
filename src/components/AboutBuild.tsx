const stack = [
  'React 18 and Vite, pre-rendered to static HTML',
  'React Three Fiber and three.js, rendering on demand, with a bloom pass on desktop',
  'GSAP with ScrollTrigger for scroll choreography, Lenis for smooth desktop scrolling',
  'Instrument Serif for display type and JetBrains Mono for labels',
]

export default function AboutBuild() {
  return (
    <section id="about-build" aria-labelledby="about-build-title" className="px-6 pt-10 md:px-14">
      <div className="mx-auto max-w-[68ch] border-t border-ink/10 pt-12 font-display text-lg leading-relaxed text-ink-body">
        <h2 id="about-build-title" className="label mb-6 !text-ink">About this build — Architecture &amp; Stack</h2>
        <p>
          NOCTURNE is a cinematic homepage concept staged as a midnight projection room: a violet-to-magenta beam lights a film strip that curls through space as you scroll, and five short scenes sit on a scroll-snap reel with a progress rail. It shows how a dramatic 3D opening can stay fast, readable and routed to a clear call to action instead of ending in a dead scroll.
        </p>
        <p className="label mt-6 !text-ink">Stack</p>
        <ul className="mt-3 list-disc pl-5">
          {stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <p className="mt-6">
          All text is real HTML above the canvas, and a CSS poster shows before WebGL starts. Film grain runs as a baked texture at 24 frames per second, only while the hero is in view. Mobile gets a menu, a persistent call to action and a touch-friendly reel. When the visitor prefers reduced motion, the scene becomes a still frame and every animation stops.
        </p>
        <p className="mt-6">
          Want a cinematic 3D website for your brand?{' '}
          <a href="https://risesitelab.com/#contact" target="_blank" rel="noopener" className="inline-block py-1 text-ink underline">Contact GrowthSite</a>.
        </p>
      </div>
    </section>
  )
}
