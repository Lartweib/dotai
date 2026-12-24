// Guards the built site's _headers (run after `npm run build`): every inline script of dist has its hash in the
// Content-Security-Policy, the placeholder is gone, and no line is longer than Cloudflare accepts.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const walk = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? walk(join(dir, n)) : [join(dir, n)]))

function built() {
  assert.ok(existsSync(join(dist, '_headers')), 'there is no dist/_headers: run `npm run build` first')
  return readFileSync(join(dist, '_headers'), 'utf8')
}

test('the CSP carries the hash of every inline script in dist', () => {
  const headers = built()
  const csp = headers.split('\n').find((l) => l.trim().startsWith('Content-Security-Policy:'))
  assert.ok(csp, 'no Content-Security-Policy line')
  assert.ok(!csp.includes('__CSP_SCRIPT_HASHES__'), 'the placeholder was not replaced: scripts/headers.mjs did not run')
  const missing = []
  for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
    for (const [, attrs, body] of readFileSync(file, 'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/\bsrc\s*=/.test(attrs) || /type\s*=\s*["']application\/(ld\+)?json["']/.test(attrs)) continue
      const token = `'sha256-${createHash('sha256').update(body).digest('base64')}'`
      if (!csp.includes(token)) missing.push(`${file.slice(dist.length)}: ${token}`)
    }
  }
  assert.deepEqual(missing, [], 'inline scripts with no hash in the CSP')
})

test('no line of _headers is longer than Cloudflare accepts', () => {
  for (const line of built().split('\n')) assert.ok(line.length <= 2000, `a _headers line is ${line.length} characters (limit 2000)`)
})

/** The headers of the rule for `pattern`, as written in _headers. */
function rule(pattern) {
  const lines = built().split('\n')
  const start = lines.indexOf(pattern)
  assert.notEqual(start, -1, `no rule for ${pattern}`)
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((l) => !l.startsWith('  '))
  return rest.slice(0, end === -1 ? rest.length : end).map((l) => l.trim())
}

test('hashed assets are cached for good, fonts (unversioned names) for a while', () => {
  assert.deepEqual(rule('/_astro/*'), ['Cache-Control: public, max-age=31536000, immutable'])
  assert.deepEqual(rule('/fonts/*'), ['Cache-Control: public, max-age=2592000'])
})

test('only workers.dev addresses are kept out of search engines', () => {
  assert.deepEqual(rule('https://:version.:subdomain.workers.dev/*'), ['X-Robots-Tag: noindex'])
  assert.equal(built().match(/^\s*X-Robots-Tag:/gm).length, 1, 'X-Robots-Tag must not reach the production domain')
})

test('every page carries the Web Analytics beacon once, and the CSP lets it load and report', () => {
  const csp = built().split('\n').find((l) => l.trim().startsWith('Content-Security-Policy:'))
  const directive = (name) => csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(`${name} `)).split(/\s+/)
  assert.ok(directive('script-src').includes('https://static.cloudflareinsights.com'), 'script-src does not allow the beacon script')
  assert.ok(directive('connect-src').includes('https://cloudflareinsights.com'), 'connect-src does not allow the beacon report')
  const pages = walk(dist).filter((f) => f.endsWith('.html'))
  assert.ok(pages.length > 0)
  for (const file of pages) {
    const tags = readFileSync(file, 'utf8').match(/<script\b[^>]*static\.cloudflareinsights\.com\/beacon\.min\.js[^>]*>/g) ?? []
    assert.equal(tags.length, 1, `${file.slice(dist.length)} carries ${tags.length} beacons`)
  }
})
