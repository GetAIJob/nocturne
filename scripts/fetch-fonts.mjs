// One-off: download the latin woff2 of the families already used (self-hosting, SIL OFL, no new families).
import { writeFileSync } from 'node:fs'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128 Safari/537.36'
const url = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400&display=swap'
const css = await (await fetch(url, { headers: { 'user-agent': UA } })).text()
for (const m of css.matchAll(/\/\* latin \*\/\s*@font-face\s*{([\s\S]*?)}/g)) {
  const b = m[1]
  const fam = /font-family: '([^']+)'/.exec(b)[1].toLowerCase().replace(/ /g, '-')
  const style = /font-style: (\w+)/.exec(b)[1]
  const src = /url\(([^)]+)\)/.exec(b)[1]
  const name = `${fam}-${style}.woff2`
  const buf = Buffer.from(await (await fetch(src)).arrayBuffer())
  writeFileSync(new URL(`../public/fonts/${name}`, import.meta.url), buf)
  console.log(name, buf.length, /unicode-range: ([^;]+)/.exec(b)[1])
}
