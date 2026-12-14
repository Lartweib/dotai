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
