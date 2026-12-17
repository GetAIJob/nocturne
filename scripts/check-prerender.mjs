// Build gate: the page copy must be present in dist/index.html without running JavaScript.
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
const decode = (s) => s.replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/ |&nbsp;/g, ' ')
const body = html.slice(html.indexOf('<body'))
const flat = (s) => s.replace(/\s+/g, '').toLowerCase()
const text = decode(body.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' '))

const fails = []
const scenes = readFileSync(new URL('../src/data/scenes.ts', import.meta.url), 'utf8')
const fields = [...scenes.matchAll(/^\s+(?:title|setting|excerpt|duration|palette): '((?:[^'\\]|\\.)*)',?$/gm)].map((m) => m[1].replace(/\\'/g, "'"))
if (fields.length !== 25) fails.push(`expected 25 scene strings (5 scenes x 5), found ${fields.length}`)
const need = [
  ...fields,
  'Nocturne', 'A cinema of quiet moments', 'Five frames from films', 'that never were.', 'Enter the screening',
  'Five scenes, projected.', 'Swipe, drag or use the arrows',
  'Cinema is not the action.', 'The pages that follow are five of them.',
  'Last call at the diner.', 'The corner booth faces the street', 'shows only the rain.', 'Setting', 'Roadside diner interior', '40mm anamorphic', 'Kodak Vision3 500T', 'Long-take, locked tripod', '06:11',
  'We are two', 'write to the projector.', 'Contact the studio', 'A projector focus', 'ALL RIGHTS, SLOWLY, RESERVED'.toLowerCase().replace(/^./, (c) => c.toUpperCase()),
  'About this build', 'Set in Instrument Serif', 'Built by', 'GrowthSite portfolio demo',
]
for (const s of need) if (!flat(text).includes(flat(s))) fails.push(`missing text: ${s}`)
if ((body.match(/<h1[\s>]/g) || []).length !== 1) fails.push('H1 count != 1')
if (!/<h1[^>]*>Nocturne<\/h1>/.test(body)) fails.push('H1 is not the single text node "Nocturne"')
if (!body.includes('<main id="main"')) fails.push('missing <main id="main">')
if (!html.includes('application/ld+json')) fails.push('missing JSON-LD')
if (!/<ul[^>]*id="reel-strip"/.test(body) || (body.match(/class="frame"/g) || []).length !== 5) fails.push('reel strip with five frames missing')
if (/style="[^"]*opacity:\s*0[;"]/.test(body)) fails.push('hidden initial state (opacity:0) in static HTML')
if (/href="#"/.test(body)) fails.push('href="#" in static HTML')
for (const [, id] of body.matchAll(/href="#([^"]+)"/g)) if (!body.includes(`id="${id}"`)) fails.push(`dead fragment link #${id}`)
if (fails.length) {
  console.error('check-prerender FAILED\n  ' + fails.join('\n  '))
  process.exit(1)
}
console.log(`check-prerender: OK (${text.replace(/\s+/g, ' ').length} characters of text without JavaScript)`)
