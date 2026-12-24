import { test, expect } from '@playwright/test'

/** What a visitor would see go wrong: console errors, uncaught errors, and requests that fail. */
async function watch(page) {
  const problems = []
  // The Web Analytics beacon only reports for the real host: from a local address Cloudflare refuses it (CORS), which says nothing about the page.
  await page.route(/^https:\/\/cloudflareinsights\.com\//, (route) => route.fulfill({ status: 204, headers: { 'access-control-allow-origin': route.request().headers().origin ?? '*' } }))
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`) })
  page.on('pageerror', (e) => problems.push(`uncaught: ${e.message}`))
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`))
  page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()}: ${r.url()}`) })
  return problems
}

/** Scrolls the way a hand does, with the wheel, from the top to the bottom of the page, so every scene plays. */
async function scrollThrough(page) {
  await page.mouse.move(2, 200)
  for (let i = 0; i < 200; i++) {
    const [y, h, vh] = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight, innerHeight])
    if (y + vh >= h - 2) break
    await page.mouse.wheel(0, 600)
    await page.waitForTimeout(30)
  }
  await page.waitForTimeout(800)
}

for (const [path, lang] of [['/', 'en'], ['/es/', 'es']]) {
  for (const [width, height] of [[1440, 900], [375, 667]]) {
    test(`the ${lang} landing plays at ${width} with no errors`, async ({ page }) => {
      const problems = await watch(page)
      await page.setViewportSize({ width, height })
      await page.goto(path)
      const html = page.locator('html')
      await expect(html).toHaveAttribute('lang', lang)
      await expect(html).toHaveAttribute('data-boot', '')
      await expect(page.locator('#hero-h')).toBeVisible()
      await scrollThrough(page)

      // The two faces pin where there is room for them (a wide, tall window); the page never gave up.
      await expect(html).toHaveClass(/\bjs\b/)
      await expect(html).not.toHaveClass(/\bflat\b/)
      await expect(page.locator('.sc.is-pinned')).toHaveCount(width >= 901 ? 1 : 0)
      // nothing wider than the window
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(problems).toEqual([])
    })
  }
}

/** The headline's word whose letters are all visible, and the space between its last letter and the full stop. */
const shownWord = (page) => page.evaluate(() => {
  const word = [...document.querySelectorAll('.dr-word')].find((w) => w.querySelector('i') && [...w.querySelectorAll('i')].every((l) => getComputedStyle(l).opacity === '1'))
  if (!word) return null
  const gap = document.querySelector('.dr-cycle-row .dr-dot').getBoundingClientRect().left - word.lastElementChild.getBoundingClientRect().right
  return { word: word.textContent, attached: Math.abs(gap) <= 1.5 }
})

test('the hero headline reads as one sentence while its last word takes turns', async ({ page }) => {
  await page.goto('/')
  const headline = page.locator('#hero-h')
  await expect(headline).toHaveAccessibleName('Configure once. Adjust per project.')
  await expect.poll(() => shownWord(page), { timeout: 15_000 }).toEqual({ word: 'machine', attached: true })
  await expect(page.locator('.dr-cap em.on')).toContainText('variants/work')
  await expect(headline).toHaveAccessibleName('Configure once. Adjust per project.')
  // a smaller screen sets the type smaller: the full stop follows the word there too
  await page.setViewportSize({ width: 375, height: 667 })
  await expect.poll(() => shownWord(page)).toEqual({ word: 'machine', attached: true })
})

test('with reduced motion the hero word stands still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForTimeout(7000) // the first turn comes before this when motion is on
  await expect(page.locator('.dr-word:visible')).toHaveText(['project'])
  await expect(page.locator('.dr-cap em.on')).toContainText('profiles/web')
})

/** Scrolls so that `p` of the pinned section's own scroll is behind the visitor, and stays there. */
const scrollWithin = (page, sel, p) => page.evaluate(([sel, p]) => {
  const sec = document.querySelector(sel)
  scrollTo({ top: sec.getBoundingClientRect().top + scrollY + (sec.offsetHeight - innerHeight) * p, behavior: 'instant' })
}, [sel, p])
/** Each of the problem sheet's headings and its caption is fully there or fully gone. */
const faded = (page) => page.locator('#problem .pb-head h2 > span, #problem .pb-cap').evaluateAll((els) => els.map((e) => Number(getComputedStyle(e).opacity)))

for (const width of [1440, 375]) {
  test(`at ${width} the problem never rests half faded and ends as one pack writing to three agents`, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 900 ? 900 : 812 })
    await page.goto('/')
    const sec = page.locator('#problem')
    // stop in the middle of the change: the drawing goes on by itself to the tangle or to the order, never to something between
    for (const [p, state] of [[0.26, '0'], [0.72, '1']]) {
      await scrollWithin(page, '#problem', p)
      await expect(sec).toHaveAttribute('data-state', state, { timeout: 10_000 })
      for (const o of await faded(page)) expect([0, 1]).toContain(o)
    }
    await scrollWithin(page, '#problem', 1)
    await expect(sec).toHaveAttribute('data-state', '1', { timeout: 10_000 })
    expect(await faded(page)).toEqual([0, 1, 1])
    // the three agents and the lines to them are painted in full (being in the page says nothing about their opacity)
    for (const part of ['#problem-svg .pb-agent', '#problem-svg .pb-link']) {
      expect(await page.locator(part).evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))).toEqual(['1', '1', '1'])
    }
    for (const name of ['CLAUDE.md', 'GEMINI.md', 'AGENTS.md']) {
      await expect(page.locator('#problem-svg').getByText(name, { exact: true }).last()).toHaveCSS('opacity', '1')
    }
  })
}

/** The contrast of each name in the list of what the agent reads against its panel, with the opacity it is painted at. Colours go through a canvas, which
    reads every CSS colour space. */
const contrasts = (page) => page.locator('.ly-reads .ly-nm').evaluateAll((names) => {
  const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
  const rgb = (color) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3) }
  const luminance = (c) => c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  return names.map((name) => {
    const paper = rgb(getComputedStyle(name.closest('.ly-reads')).backgroundColor)
    let alpha = 1
    for (let n = name; n; n = n.parentElement) alpha *= Number(getComputedStyle(n).opacity)
    const ink = rgb(getComputedStyle(name).color).map((v, i) => v * alpha + paper[i] * (1 - alpha))
    const [hi, lo] = [luminance(ink), luminance(paper)].sort((a, b) => b - a)
    return (hi + 0.05) / (lo + 0.05)
  })
})

for (const colorScheme of ['light', 'dark']) {
  test(`in ${colorScheme}, the lines the agent has not read yet can still be read`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.goto('/')
    await scrollWithin(page, '#layers', 0)
    await expect(page.locator('.ly-reads .it').first()).toHaveAttribute('style', /--k: 0/)
    // WCAG AA for text
    for (const ratio of await contrasts(page)) expect(ratio).toBeGreaterThanOrEqual(4.5)
  })
}

/** How much of each agent's dimension line is drawn: the horizontal scale of its `::before`. */
const dimensionLines = (page) => page.locator('.ag-dim').evaluateAll((els) => els.map((e) => new DOMMatrix(getComputedStyle(e, '::before').transform).a))

test('each agent ends with its own file, and its line is drawn only then', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.ag-morph')).toHaveText(['overview.md', 'overview.md', 'overview.md'])
  await expect.poll(() => dimensionLines(page)).toEqual([0, 0, 0])
  // the first agent's turn: its line, and not the others'
  await scrollWithin(page, '#agents', 0.2)
  await expect.poll(() => dimensionLines(page)).toEqual([1, 0, 0])
  await scrollWithin(page, '#agents', 1)
  await expect(page.locator('.ag-morph')).toHaveText(['CLAUDE.md', 'GEMINI.md', 'AGENTS.md'], { timeout: 10_000 })
  await expect.poll(() => dimensionLines(page)).toEqual([1, 1, 1])
})

test('the backup scale is read with the arrow keys', async ({ page }) => {
  await page.goto('/')
  const marks = page.getByRole('tablist', { name: 'Example backup history' }).getByRole('tab')
  const heading = page.locator('#sf-detail h3')
  await expect(heading).toHaveText('Jun 27 : Switch to work')
  await marks.last().focus()
  await page.keyboard.press('ArrowLeft')
  await expect(marks.nth(4)).toBeFocused()
  await expect(marks.nth(4)).toHaveAttribute('aria-selected', 'true')
  await expect(heading).toHaveText('Jun 03 : Permissions change')
  await page.keyboard.press('ArrowRight')
  await expect(heading).toHaveText('Jun 27 : Switch to work')
})
