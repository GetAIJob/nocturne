// Post-build: injects the server-rendered markup of <App /> into dist/index.html, then removes dist-ssr.
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const htmlPath = resolve(root, 'dist/index.html')
const ssrDir = resolve(root, 'dist-ssr')
const entry = ['entry-server.js', 'entry-server.mjs'].map((f) => resolve(ssrDir, f)).find(existsSync)
if (!entry) throw new Error('prerender: SSR bundle not found in dist-ssr')

const { render } = await import(pathToFileURL(entry).href)
const markup = render()
const html = readFileSync(htmlPath, 'utf8')
if (!html.includes('<div id="root"></div>')) throw new Error('prerender: empty <div id="root"></div> not found')
writeFileSync(htmlPath, html.replace('<div id="root"></div>', () => `<div id="root">${markup}</div>`))
// Real build date for the sitemap (never in the future).
const sm = resolve(root, 'dist/sitemap.xml')
if (existsSync(sm)) {
  const today = new Date().toISOString().slice(0, 10)
  writeFileSync(sm, readFileSync(sm, 'utf8').replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${today}</lastmod>`))
}
rmSync(ssrDir, { recursive: true, force: true })
console.log(`prerender: injected ${markup.length} characters into dist/index.html`)
