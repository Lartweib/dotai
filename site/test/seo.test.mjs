// What search engines read in the built site (run after `npm run build`).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const site = 'https://dotai.lartweib.com'
const page = (path) => readFileSync(new URL(`../dist${path}index.html`, import.meta.url), 'utf8')
const metas = (html, name) => [...html.matchAll(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`, 'g'))].map((m) => m[1])
const alternates = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]))

for (const [en, es] of [['/', '/es/'], ['/privacy/', '/es/privacy/']]) {
  test(`${en} and ${es} name each other and their locales`, () => {
    const pair = { en: site + en, es: site + es, 'x-default': site + en }
    for (const [path, locale, other] of [[en, 'en_US', 'es_ES'], [es, 'es_ES', 'en_US']]) {
      const html = page(path)
      assert.deepEqual(alternates(html), pair, path)
      assert.deepEqual(metas(html, 'og:locale'), [locale], path)
      assert.deepEqual(metas(html, 'og:locale:alternate'), [other], path)
    }
  })
}

test('the landing descriptions are not cut by a search engine', () => {
  for (const path of ['/', '/es/']) {
    const [description] = metas(page(path), 'description')
    assert.ok(description.length >= 70 && description.length <= 155, `${path}: ${description.length} characters`)
  }
})

test('the landings, and only they, carry structured data for the site and the application', () => {
  const version = JSON.parse(readFileSync(new URL('../../.release-please-manifest.json', import.meta.url), 'utf8'))['.']
  const blocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]))
  for (const path of ['/', '/es/']) {
    const [block] = blocks(page(path))
    const byType = Object.fromEntries(block['@graph'].map((n) => [n['@type'], n]))
    assert.equal(byType.WebSite.url, site + '/')
    const app = byType.SoftwareApplication
    assert.equal(app.url, site + path)
    assert.equal(app.softwareVersion, version)
    assert.equal(app.offers.price, 0)
    assert.equal(app.description, metas(page(path), 'description')[0])
  }
  for (const path of ['/privacy/', '/docs/']) assert.deepEqual(blocks(page(path)), [], path)
})

// Browsers and crawlers ask for /favicon.ico whatever the page declares.
test('favicon.ico holds 16, 32 and 48 px images', () => {
  const ico = readFileSync(new URL('../dist/favicon.ico', import.meta.url))
  assert.equal(ico.readUInt16LE(2), 1, 'not an icon file')
  const widths = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico[6 + 16 * i]).sort((a, b) => a - b)
  assert.deepEqual(widths, [16, 32, 48])
})

test('llms.txt lists every docs page with what it holds', () => {
  const text = readFileSync(new URL('../dist/llms.txt', import.meta.url), 'utf8')
  assert.match(text, /^# dotai\n\n> \S/)
  const listed = [...text.matchAll(/^- \[[^\]]+\]\((https:\/\/dotai\.lartweib\.com\/docs\/[^)]+)\): (?!undefined$)\S.*$/gm)].map((m) => m[1]).sort()
  // The sitemap is the list of pages; the docs home and the changelog are not content pages.
  const sitemap = readFileSync(new URL('../dist/sitemap-0.xml', import.meta.url), 'utf8')
  const pages = [...sitemap.matchAll(/<loc>([^<]+\/docs\/[^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => !u.endsWith('/docs/changelog/')).sort()
  assert.deepEqual(listed, pages.filter((u) => u !== site + '/docs/'))
})

// The heading names the page inside the docs; the title has to say it to someone who only sees a search result.
test('written docs pages have a title of their own for search, the same on social cards', () => {
  const sitemap = readFileSync(new URL('../dist/sitemap-0.xml', import.meta.url), 'utf8')
  const paths = [...sitemap.matchAll(/<loc>https:\/\/dotai\.lartweib\.com(\/docs\/(?:(?:getting-started|guides|concepts)\/[^<]+)?)<\/loc>/g)].map((m) => m[1])
  assert.ok(paths.length > 10)
  const titles = new Set()
  for (const path of paths) {
    const html = page(path)
    const title = html.match(/<title>([^<]*)<\/title>/)[1]
    assert.ok(title.length >= 30 && title.length <= 65, `${path}: "${title}" has ${title.length} characters`)
    assert.ok(title.includes('dotai'), path)
    assert.deepEqual(metas(html, 'og:title'), [title.replace(/ · dotai$/, '')], path)
    titles.add(title)
  }
  assert.equal(titles.size, paths.length, 'two pages share a title')
})

test('docs pages state the og:locale in full', () => {
  assert.deepEqual(metas(page('/docs/'), 'og:locale'), ['en_US'])
})
