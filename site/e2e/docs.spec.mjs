import { test, expect } from '@playwright/test'

test('the docs search finds pages', async ({ page }) => {
  await page.goto('/docs/')
  await page.locator('site-search button[data-open-modal]').click()
  const field = page.locator('.pagefind-ui__search-input')
  await expect(field).toBeVisible()
  await field.fill('install')
  const first = page.locator('.pagefind-ui__result-link').first()
  await expect(first).toBeVisible({ timeout: 20_000 })
  expect(await first.getAttribute('href')).toMatch(/^\/docs\//)
})

// The docs are English only: there is no /es/docs/, and what answers there is the 404 page, in Spanish.
test('/es/docs/ is the Spanish 404', async ({ page }) => {
  const response = await page.goto('/es/docs/')
  expect(response.status()).toBe(404)
  await expect(page.locator('html')).toHaveAttribute('lang', 'es')
  await expect(page.locator('h1:visible')).toHaveText(/Aquí no hay nada/)
})

test('an unknown address is the English 404', async ({ page }) => {
  const response = await page.goto('/docs/no-such-page/')
  expect(response.status()).toBe(404)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.locator('h1:visible')).toHaveText(/Nothing here/)
})
