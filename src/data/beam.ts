/**
 * Hero composition per breakpoint class. Points are normalised stage coordinates (u right, v down, 0..1).
 * The CSS/SVG poster and the WebGL ribbon read the SAME numbers; gs-day7.mjs checks them against the
 * measured [data-frame-safe] rectangles.
 */
export type Layout = 'wide' | 'mid' | 'narrow'

export interface Composition {
  ribbon: [number, number, number][] // u, v, depth z (world units, + toward camera)
  width: number // ribbon width as a fraction of stage height
  origin: [number, number] // beam origin (u, v)
  target: [number, number] // beam axis aim (u, v)
  half: number // beam half angle, radians
}

export const composition: Record<Layout, Composition> = {
  wide: {
    ribbon: [[0.4, 0.17, -0.3], [0.56, 0.19, 0.0], [0.72, 0.26, 0.3], [0.8, 0.4, 0.5], [0.76, 0.56, 0.3], [0.68, 0.72, 0.0], [0.7, 0.88, -0.2], [0.74, 1.05, -0.3]],
    width: 0.15,
    origin: [-0.01, -0.02],
    target: [0.86, 0.3],
    half: 0.14,
  },
  mid: {
    ribbon: [[0.42, 0.27, -0.3], [0.64, 0.25, 0.0], [0.84, 0.31, 0.3], [0.96, 0.41, 0.3], [1.12, 0.53, -0.1]],
    width: 0.1,
    origin: [-0.01, -0.02],
    target: [0.9, 0.3],
    half: 0.15,
  },
  narrow: {
    ribbon: [[0.28, 0.02, -0.3], [0.5, 0.06, 0.0], [0.74, 0.1, 0.3], [0.92, 0.19, 0.3], [1.0, 0.31, 0.2], [1.12, 0.43, -0.2]],
    width: 0.085,
    origin: [-0.02, -0.01],
    target: [0.9, 0.2],
    half: 0.22,
  },
}

/** The poster SVG viewBox per layout; the canvas maps the same box with the same "slice" rule. */
export const viewBox: Record<Layout, [number, number]> = { wide: [1600, 900], mid: [900, 1200], narrow: [430, 860] }

/** Maps a composition point (u, v) to normalised screen coordinates of a W x H stage ("xMidYMid slice"). */
export function fit(layout: Layout, W: number, H: number) {
  const [vw, vh] = viewBox[layout]
  const s = Math.max(W / vw, H / vh)
  return (u: number, v: number): [number, number] => [0.5 + ((u - 0.5) * vw * s) / W, 0.5 + ((v - 0.5) * vh * s) / H]
}

export const layoutFor = (w: number): Layout => (w >= 1024 ? 'wide' : w >= 768 ? 'mid' : 'narrow')

/** Catmull-Rom (centripetal not needed: even spacing) sampled in normalised space; shared with the poster. */
export function sample(pts: number[][], steps: number): [number, number][] {
  const out: [number, number][] = []
  const n = pts.length
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)]
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  out.push([pts[n - 1][0], pts[n - 1][1]])
  return out
}
