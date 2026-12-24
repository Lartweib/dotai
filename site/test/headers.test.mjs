// Guards the built site's _headers (run after `npm run build`): every inline script of dist has its hash in the
// Content-Security-Policy, the placeholder is gone, and no line is longer than Cloudflare accepts.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { unstable_startWorker } from 'wrangler'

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

// The built site served by the same asset server as production's (wrangler, on this machine): what a visitor and a
// search engine get back, by host and path.
test('previews stay unindexed, and only hashed assets are cached for good', async (t) => {
  built()
  const worker = await unstable_startWorker({
    config: fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)),
    dev: { server: { hostname: '127.0.0.1', port: 0 }, inspector: false, logLevel: 'error' },
  })
  t.after(() => worker.dispose())
  await worker.ready
  const get = async (url) => {
    const response = await worker.fetch(url)
    assert.equal(response.status, 200, url)
    await response.arrayBuffer()
    return response.headers
  }

  const production = await get('https://dotai.lartweib.com/')
  assert.equal(production.get('x-robots-tag'), null)
  assert.ok(production.get('content-security-policy'), 'production has no Content-Security-Policy')
  assert.doesNotMatch(production.get('cache-control'), /immutable/)

  const preview = await get('https://abc123-dotai-site.lartweib.workers.dev/')
  assert.equal(preview.get('x-robots-tag'), 'noindex')

  const [asset] = readdirSync(join(dist, '_astro'))
  const hashed = await get(`https://dotai.lartweib.com/_astro/${asset}`)
  assert.equal(hashed.get('cache-control'), 'public, max-age=31536000, immutable')

  const font = await get('https://dotai.lartweib.com/fonts/dm-mono-latin-400-normal.woff2')
  assert.equal(font.get('cache-control'), 'public, max-age=2592000')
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
