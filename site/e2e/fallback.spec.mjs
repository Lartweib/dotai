import { test, expect } from '@playwright/test'

// `html.js` hides what the scenes reveal. If the script cannot play, the visitor must still get the whole page: it is what these tests hold.
test.use({ viewport: { width: 1440, height: 900 } })

/** What the flat page shows that the pinned page hides until its scenes play. */
async function expectReadable(page) {
  const html = page.locator('html')
  await expect(html).not.toHaveClass(/\bjs\b/)
  await expect(page.locator('#hero-h')).toBeVisible()
  // the headline's words share one place: only the first shows, and the drawing gives way to its description
  await expect(page.locator('.dr-word:visible')).toHaveCount(1)
  await expect(page.locator('.s-hero-alt')).toBeVisible()
  for (const id of ['#layers-h', '#agents-h', '#safety-h', '#fl-h', '#close-h']) await expect(page.locator(id)).toBeVisible()
  // what a drawing says is said in words where the script would draw it
  await expect(page.locator('.pb-alt')).toBeVisible()
  await expect(page.locator('.sf-list li').first()).toBeVisible()
  // every layer's step and every line the agent reads, and each agent's file under its own name
  for (const step of await page.locator('.ly-step').all()) await expect(step).toHaveCSS('opacity', '1')
  await expect(page.locator('.ly-reads .it > .ly-nm').first()).toHaveCSS('opacity', '1')
  await expect(page.locator('.ag-morph')).toHaveText(['CLAUDE.md', 'GEMINI.md', 'AGENTS.md'])
  // the pinned sheets are tall sticky stages; flat, the page is the sheets in a column
  for (const stage of ['#problem .sh-stick', '#layers .sh-stick', '#agents .sh-stick', '#faces .s-pin']) await expect(page.locator(stage)).not.toHaveCSS('position', 'sticky')
  await expect(page.locator('#faces')).not.toHaveClass(/\bis-pinned\b/)
  expect(await page.evaluate(() => document.documentElement.scrollHeight < innerHeight * 14)).toBe(true)
}

test('a script that never loads leaves the readable page', async ({ page }) => {
  await page.route(/\/_astro\/.*\.js(\?.*)?$/, (route) => route.abort())
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/\bflat\b/, { timeout: 15_000 })
  await expect(page.locator('html')).not.toHaveAttribute('data-boot', '')
  await expectReadable(page)
})

test('a script that does not parse leaves the readable page', async ({ page }) => {
  await page.route(/\/_astro\/LandingLayout.*\.js(\?.*)?$/, (route) => route.fulfill({ contentType: 'text/javascript', body: 'export const broken = ;' }))
  await page.goto('/')
  await expect(page.locator('html')).toHaveClass(/\bflat\b/, { timeout: 15_000 })
  await expectReadable(page)
})

// A scene that throws while it is built, in the script's first turn (the layers) or after the UI face is drawn (the two faces).
for (const [name, stage] of [['a sheet that cannot be drawn', 'ly-svg'], ['the two faces, built after the UI is drawn', 'fl-stage']]) {
  test(`${name} leaves the readable page`, async ({ page }) => {
    const errors = []
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
    await page.addInitScript((cls) => {
      const get = Object.getOwnPropertyDescriptor(Element.prototype, 'clientWidth').get
      Object.defineProperty(Element.prototype, 'clientWidth', {
        configurable: true,
        get() {
          if (this.classList && this.classList.contains(cls)) throw new Error('e2e: this scene cannot be laid out')
          return get.call(this)
        },
      })
    }, stage)
    await page.goto('/')
    await expect(page.locator('html')).toHaveClass(/\bflat\b/, { timeout: 15_000 })
    await expectReadable(page)
    expect(errors.some((e) => e.includes('showing the flat page'))).toBe(true)
  })
}
