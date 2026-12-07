import test from 'node:test'
import assert from 'node:assert/strict'
import { plainText, safeLinks } from '../src/changelog-safe.mjs'

// The shape release-please writes today must come through as it is.
test('a release-please entry is left as it is', () => {
  const entry = [
    '## [0.2.0](https://github.com/Lartweib/dotai/compare/v0.1.2...v0.2.0) (2026-11-23)',
    '',
    '### Features',
    '',
    '* **harness:** promote OpenCode to supported ([c09765d](https://github.com/Lartweib/dotai/commit/c09765d))',
    '* **cli:** every command takes `--json` and prints a versioned envelope (docs/CLI-JSON.md)',
    '* **x:** see <https://example.com/a?b=c> or <me@example.com>',
    '',
  ].join('\n')
  assert.equal(plainText(entry), entry)
})

test('a tag, a comment and a script in a subject become text', () => {
  const out = plainText('* **x:** <b>bold</b> <script>alert(1)</script> <img src=x onerror=alert(2)> <!-- c --> <div class="a">\n\n<div onclick="x()">block</div>')
  assert.ok(!/<[a-zA-Z!/]/.test(out), out)
  assert.match(out, /&lt;script>alert\(1\)&lt;\/script>/)
  assert.match(out, /^&lt;div onclick/m)
})

test('code is not touched, inline or fenced', () => {
  const md = ['use `<tag>` and ``a <b> ` c``', '', '```html', '<script>x</script>', '```', '', '~~~', '<b>', '~~~', '<b>after'].join('\n')
  const out = plainText(md).split('\n')
  assert.equal(out[0], 'use `<tag>` and ``a <b> ` c``')
  assert.equal(out[3], '<script>x</script>')
  assert.equal(out[7], '<b>')
  assert.equal(out[9], '&lt;b>after')
})

test('an escaped angle bracket and an unclosed tag stay inert', () => {
  assert.equal(plainText('a \\<b> c'), 'a \\<b> c')
  assert.match(plainText('open <div class="x'), /^open &lt;div/)
})

test('a link that runs a script points nowhere', () => {
  const html = '<p><a href="javascript:alert(1)">a</a> <a href=" JaVa\tScRiPt:x">b</a> <a href=\'data:text/html,x\'>c</a> <a href="https://ok.example/?q=javascript:">d</a> <img src="vbscript:x"></p>'
  const out = safeLinks(html)
  assert.ok(!/(javascript|vbscript|data):/i.test(out.replace('?q=javascript:', '')), out)
  assert.match(out, /href="https:\/\/ok\.example\/\?q=javascript:"/)
})

test('code that shows a script link as text is left as it is', () => {
  const html = '<pre><code>&lt;a href="javascript:x"&gt; href="javascript:y"</code></pre><button data-code="<a href=&quot;javascript:x&quot;>">'
  assert.equal(safeLinks(html), html)
})
