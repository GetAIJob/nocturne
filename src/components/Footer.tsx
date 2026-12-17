const columns = [
  ['Nocturne Studio', 'Above the cinema'],
  ['Colophon', 'Set in Instrument Serif & JetBrains Mono'],
  ['Build', 'R3F · GSAP · 24fps · grain'],
  ['© MMXXVI', 'All rights, slowly, reserved.'],
]

export default function Footer() {
  return (
    <footer id="site-footer" className="relative px-6 pb-36 pt-20 md:px-14 md:pb-20">
      <div aria-hidden="true" className="hairline mb-10" />
      <div className="label mx-auto grid max-w-[88rem] grid-cols-2 gap-8 md:grid-cols-4">
        {columns.map(([k, v], i) => (
          <div key={k} className={i === 3 ? 'md:text-right' : ''}>
            <div className="mb-2 !text-ink-body" style={{ color: 'var(--color-ink-body)' }}>{k}</div>
            <div>{v}</div>
          </div>
        ))}
      </div>
      <p className="label mt-8 text-center !tracking-[0.1em] !normal-case">
        Built by{' '}
        <a href="https://risesitelab.com/" target="_blank" rel="noopener" className="inline-block py-2 underline">GrowthSite</a>
      </p>
    </footer>
  )
}
