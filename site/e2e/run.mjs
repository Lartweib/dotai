// npm run test:e2e [-- --base-url=<url>] [playwright test options]
// Playwright's own command line has no base URL option: this takes it and hands it to the config.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const site = fileURLToPath(new URL('..', import.meta.url))
const args = process.argv.slice(2)
const rest = []
let base = ''
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--base-url=')) base = args[i].slice('--base-url='.length)
  else if (args[i] === '--base-url') base = args[++i] ?? ''
  else rest.push(args[i])
}
if (base && !/^https?:\/\//.test(base)) {
  console.error(`test:e2e: --base-url must be an http(s) URL, got "${base}"`)
  process.exit(2)
}
if (!base && !existsSync(new URL('../dist/index.html', import.meta.url))) {
  console.error('test:e2e: there is no build to serve. Run `npm run build` first, or pass --base-url=<url>.')
  process.exit(2)
}

const cli = createRequire(import.meta.url).resolve('@playwright/test/cli')
const child = spawn(process.execPath, [cli, 'test', ...rest], { cwd: site, stdio: 'inherit', env: { ...process.env, E2E_BASE_URL: base.replace(/\/+$/, '') } })
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)))
