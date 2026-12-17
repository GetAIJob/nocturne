import { composition, sample, viewBox, type Layout } from '@/data/beam'
import { palette } from '@/lib/palette'

const gels = [palette.gel1, palette.gel2, palette.gel3, palette.gel4, palette.gel5]
const f = (n: number) => n.toFixed(1)

/** Point and unit tangent at arc-length fraction t along a polyline. */
function along(pts: [number, number][], cum: number[], t: number) {
  const target = t * cum[cum.length - 1]
  let i = 1
  while (i < cum.length - 1 && cum[i] < target) i++
  const k = (target - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
  const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
  const l = Math.hypot(x1 - x0, y1 - y0) || 1
  return { x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k, tx: (x1 - x0) / l, ty: (y1 - y0) / l }
}

/** The CSS/SVG hero: shown from first paint, and the only hero under reduced motion or without WebGL. */
function PosterSvg({ layout }: { layout: Layout }) {
  const [W, H] = viewBox[layout]
  const c = composition[layout]
  const pts = sample(c.ribbon, 16).map(([u, v]) => [u * W, v * H] as [number, number])
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const w = c.width * H
  const O = [c.origin[0] * W, c.origin[1] * H]
  const T = [c.target[0] * W, c.target[1] * H]
  const d = Math.hypot(T[0] - O[0], T[1] - O[1])
  const dx = (T[0] - O[0]) / d, dy = (T[1] - O[1]) / d
  const Len = d * 1.7
  const wedge = (a: number) => {
    const r = Len * Math.tan(a)
    return `${f(O[0])},${f(O[1])} ${f(O[0] + dx * Len - dy * r)},${f(O[1] + dy * Len + dx * r)} ${f(O[0] + dx * Len + dy * r)},${f(O[1] + dy * Len - dx * r)}`
  }
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)} ${f(y)}`).join('')
  const edge = (s: number) =>
    pts
      .map(([x, y], i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        return `${i ? 'L' : 'M'}${f(x - ((b[1] - a[1]) / l) * s)} ${f(y + ((b[0] - a[0]) / l) * s)}`
      })
      .join('')
  const id = `pg-${layout}`
  return (
    <svg data-layout={layout} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" focusable="false">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={f(O[0])} y1={f(O[1])} x2={f(O[0] + dx * Len)} y2={f(O[1] + dy * Len)}>
          <stop offset="0" stopColor={palette.violetCore} stopOpacity=".7" />
          <stop offset=".55" stopColor={palette.magenta} stopOpacity=".16" />
          <stop offset="1" stopColor={palette.magenta} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={wedge(c.half)} fill={`url(#${id})`} opacity=".4" />
      <polygon points={wedge(c.half * 0.62)} fill={`url(#${id})`} opacity=".5" />
      <polygon points={wedge(c.half * 0.3)} fill={`url(#${id})`} opacity=".6" />
      <circle cx={f(O[0])} cy={f(O[1])} r="26" fill={palette.violetCore} opacity=".35" />
      <circle cx={f(O[0])} cy={f(O[1])} r="7" fill={palette.ink} />
      <path d={line} fill="none" stroke={palette.bgSoft} strokeOpacity=".85" strokeWidth={f(w)} strokeLinecap="round" />
      <path d={line} fill="none" stroke={palette.violetSoft} strokeOpacity=".2" strokeWidth={f(w)} strokeLinecap="round" />
      <path d={edge(w * 0.4)} fill="none" stroke={palette.bg} strokeWidth={f(w * 0.075)} strokeDasharray={`${f(w * 0.07)} ${f(w * 0.1)}`} />
      <path d={edge(-w * 0.4)} fill="none" stroke={palette.bg} strokeWidth={f(w * 0.075)} strokeDasharray={`${f(w * 0.07)} ${f(w * 0.1)}`} />
      {gels.map((g, i) => {
        const p = along(pts, cum, (i + 0.5) / 5)
        const hl = (cum[cum.length - 1] / 5) * 0.4, hw = w * 0.31
        const deg = (Math.atan2(p.ty, p.tx) * 180) / Math.PI
        return (
          <g key={g} transform={`translate(${f(p.x)} ${f(p.y)}) rotate(${f(deg)})`}>
            <rect x={f(-hl)} y={f(-hw)} width={f(hl * 2)} height={f(hw * 2)} fill={g} />
            {/* "slice" cover-fits the still and clips it to the frame window */}
            <image href={`/scenes/s${i + 1}.webp`} x={f(-hl)} y={f(-hw)} width={f(hl * 2)} height={f(hw * 2)} preserveAspectRatio="xMidYMid slice" opacity=".92" />
            <rect x={f(-hl)} y={f(-hw)} width={f(hl * 2)} height={f(hw * 2)} fill="none" stroke={g} strokeOpacity=".7" strokeWidth="1" />
          </g>
        )
      })}
    </svg>
  )
}

export default function Poster() {
  return (
    <div className="poster">
      {(['narrow', 'mid', 'wide'] as Layout[]).map((l) => (
        <PosterSvg key={l} layout={l} />
      ))}
    </div>
  )
}
