// Runs after `astro build` (npm run build). Fills the Content-Security-Policy template in dist/_headers.
//
// script-src lists the SHA-256 of every inline script of the built pages instead of 'unsafe-inline', so an
// injected script does not run. The pages carry a few small inline scripts (theme before paint, the sidebar
// state, the landing's flat-page fallback), and Astro's own bundles are external files served from 'self'.
// The hashes are read from the build, so they cannot drift from the pages. `application/json` blocks are
// data, not scripts, and need none.
//
// style-src keeps 'unsafe-inline': the pages carry thousands of style="" attributes (Starlight's and the
// landing's own custom properties) and the scripts set styles for the animations. A hash cannot cover an
// attribute without 'unsafe-hashes' and one hash per value, and style injection cannot run code. 'wasm-unsafe-eval'
// is for the docs search (Pagefind runs as WebAssembly).
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const path = join(dir, name)
  return statSync(path).isDirectory() ? walk(path) : [path]
})

const hashes = new Set()
for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8')
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc\s*=/.test(attrs) || /type\s*=\s*["']application\/(ld\+)?json["']/.test(attrs)) continue
    hashes.add(`'sha256-${createHash('sha256').update(body).digest('base64')}'`)
  }
}

const target = join(dist, '_headers')
const template = readFileSync(target, 'utf8')
if (!template.includes('__CSP_SCRIPT_HASHES__')) throw new Error('headers: dist/_headers has no __CSP_SCRIPT_HASHES__ placeholder')
const out = template.replace('__CSP_SCRIPT_HASHES__', [...hashes].sort().join(' '))
// Cloudflare drops or rejects a _headers line longer than 2000 characters.
const longest = Math.max(...out.split('\n').map((line) => line.length))
if (longest > 2000) throw new Error(`headers: a line of dist/_headers is ${longest} characters, Cloudflare's limit is 2000`)
writeFileSync(target, out)
console.log(`headers: ${hashes.size} inline script hashes in the Content-Security-Policy`)
