const paths = { out: 'M3 9 9 3M4 3h5v5', right: 'M1 6h10M7 2l4 4-4 4', down: 'M6 1v10M2 7l4 4 4-4', left: 'M11 6H1M5 2 1 6l4 4' }

/** One arrow set, drawn: no glyph falls back to a system font. */
export default function Arrow({ d = 'right', className = 'ml-2' }: { d?: keyof typeof paths; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 12 12" width="0.8em" height="0.8em" fill="none" stroke="currentColor" strokeWidth="1" className={`${className} inline-block`}>
      <path d={paths[d]} />
    </svg>
  )
}
