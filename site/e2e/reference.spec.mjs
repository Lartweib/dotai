import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// The commands come from the CLI itself (tools/gendocs -list walks the same command tree dotai runs), not from the pages, so a command
// that is added without its page is a failure here. It needs Go and the repository, like the build does.
const root = fileURLToPath(new URL('../../', import.meta.url))
const commands = execFileSync('go', ['run', './tools/gendocs', '-list'], { cwd: root, encoding: 'utf8' }).split(/\r?\n/).filter(Boolean)

const pageOf = (command) => (command === 'dotai' ? '/docs/reference/' : `/docs/reference/${command.replace(/^dotai /, '').replaceAll(' ', '-')}/`)

test('every dotai command has a reference page', async ({ request }) => {
  expect(commands.length).toBeGreaterThan(10)
  for (const command of commands) {
    const response = await request.get(pageOf(command))
    expect.soft(response.status(), `${command}: ${pageOf(command)}`).toBe(200)
    const html = await response.text()
    const title = (html.match(/<h1[^>]*>([^<]*)</) ?? [])[1]
    expect.soft(title, `the heading of ${pageOf(command)}`).toBe(command === 'dotai' ? 'Command reference' : command)
  }
})
