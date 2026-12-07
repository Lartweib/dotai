import { defineConfig, devices } from '@playwright/test'

// The end-to-end checks of the built site (npm run test:e2e, e2e/run.mjs).
// - Without a base URL they serve the production build in dist/ with `astro preview` on port 4329 (run `npm run build` first).
// - With one (`npm run test:e2e -- --base-url=https://dotai.lartweib.com`) they run against that site and start nothing.
// - Chromium only, so a run stays short; E2E_ENGINES=chromium,firefox,webkit adds the others (browsers installed with `npx playwright install`).
const base = process.env.E2E_BASE_URL
const PORT = 4329
const engines = { chromium: devices['Desktop Chrome'], firefox: devices['Desktop Firefox'], webkit: devices['Desktop Safari'] }
const wanted = (process.env.E2E_ENGINES || 'chromium').split(',').map((e) => e.trim()).filter(Boolean)

export default defineConfig({
  testDir: './e2e',
  testMatch: '*.spec.mjs',
  fullyParallel: true,
  workers: process.env.CI ? 2 : undefined,
  retries: 0,
  timeout: 90_000,
  reporter: [['line']],
  outputDir: './test-results',
  use: { baseURL: base || `http://127.0.0.1:${PORT}`, trace: 'off' },
  webServer: base
    ? undefined
    : { command: `npx astro preview --host 127.0.0.1 --port ${PORT}`, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: false, timeout: 60_000 },
  projects: wanted.map((name) => {
    if (!engines[name]) throw new Error(`E2E_ENGINES: unknown engine "${name}" (chromium, firefox, webkit)`)
    return { name, use: engines[name] }
  }),
})
