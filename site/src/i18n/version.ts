import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * The released dotai version, read from release-please's manifest at build time, so the site never
 * hardcodes it. The build runs from `site/` (npm --prefix, Workers Builds root), the manifest is one level up.
 * Without the manifest (a copy of `site/` on its own) the pages simply leave the version out.
 */
export function dotaiVersion(): string | null {
  try {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), '..', '.release-please-manifest.json'), 'utf8'))
    return typeof manifest['.'] === 'string' ? manifest['.'] : null
  } catch {
    return null
  }
}
