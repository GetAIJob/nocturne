// Asserts that src/lib/palette.ts (shader colours) equals the CSS tokens in src/index.css.
import { readFileSync } from 'node:fs'
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const ts = readFileSync(new URL('../src/lib/palette.ts', import.meta.url), 'utf8')
const fails = []
let n = 0
for (const [, hex, token] of ts.matchAll(/'(#[0-9A-Fa-f]{6})',\s*\/\/\s*(--color-[\w-]+)/g)) {
  n++
  const m = new RegExp(`${token}:\\s*(#[0-9A-Fa-f]{6})`).exec(css)
  if (!m || m[1].toLowerCase() !== hex.toLowerCase()) fails.push(`${token}: palette.ts ${hex} vs css ${m?.[1]}`)
}
if (!n || fails.length) { console.error('check-palette FAILED', fails); process.exit(1) }
console.log(`check-palette: OK (${n} colours)`)
