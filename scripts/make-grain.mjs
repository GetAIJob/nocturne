// Deterministic 256x256 seamless grain tile (cool white / violet, low alpha, no blend mode) -> public/grain.webp.
// Usage: node scripts/make-grain.mjs   (needs sharp from ../18_growthsite-lab/portfolio-kit)
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(new URL('../../18_growthsite-lab/portfolio-kit/package.json', import.meta.url))
const sharp = require('sharp')
const N = 256
let seed = 24
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
const base = Float32Array.from({ length: N * N }, rnd)
const at = (x, y) => base[((y + N) % N) * N + ((x + N) % N)] // wraps, so the tile is seamless
const px = Buffer.alloc(N * N * 4)
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const soft = (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) / 4
  const v = at(x, y) * 0.6 + soft * 0.4
  const alpha = Math.round((Math.max(0, v - 0.45) * 0.14 * 255) / 3) * 3 // quantised: smaller file
  px.set([226, 222, 255, alpha], (y * N + x) * 4)
}
const out = fileURLToPath(new URL('../public/grain.webp', import.meta.url))
const info = await sharp(px, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 40, alphaQuality: 45, effort: 6 }).toFile(out)
console.log('grain.webp', info.size, 'bytes')
if (info.size > 25 * 1024) { console.error('grain.webp exceeds 25 KB'); process.exit(1) }
