// Usage: node scripts/make-scenes.mjs   (needs sharp from ../18_growthsite-lab/portfolio-kit)
// movie_images/*.png -> public/scenes/s1..s5.webp (poster frames) + strip-atlas.webp (one WebGL texture, 5 cells in a row)
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(path.resolve('../18_growthsite-lab/portfolio-kit/package.json'))
const sharp = require('sharp')
const src = ['1_Golden-Hour_Harbor', '2_Mediterranean_Bedroom', '3_Rainy_Neon_Diner_Nights', '4_Cinematic_Winter_Railroad', '5_Vintage_Theater_Projector']
const CW = 768, CH = 322
fs.mkdirSync('public/scenes', { recursive: true })
const cells = []
for (const [i, n] of src.entries()) {
  const input = `movie_images/${n}.png`
  const small = await sharp(input).resize(640, 268, { fit: 'cover' }).webp({ quality: 74, effort: 6 }).toFile(`public/scenes/s${i + 1}.webp`)
  cells.push(await sharp(input).resize(CW, CH, { fit: 'cover' }).png().toBuffer())
  console.log(`s${i + 1}.webp`, (small.size / 1024).toFixed(0), 'KB')
}
const atlas = await sharp({ create: { width: CW * 5, height: CH, channels: 3, background: '#06070F' } })
  .composite(cells.map((input, i) => ({ input, left: i * CW, top: 0 })))
  .webp({ quality: 76, effort: 6 })
  .toFile('public/scenes/strip-atlas.webp')
console.log('strip-atlas.webp', (atlas.size / 1024).toFixed(0), 'KB', atlas.width, 'x', atlas.height)
