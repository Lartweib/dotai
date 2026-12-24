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

      // The scenes pinned where there is room for them (a wide, tall window) and are plain cards elsewhere; the page never gave up.
      await expect(html).toHaveClass(/\bjs\b/)
      await expect(html).not.toHaveClass(/\bflat\b/)
      await expect(page.locator('.sc.is-pinned')).toHaveCount(width >= 901 ? 3 : 0)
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
