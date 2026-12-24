import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import { beacon } from './analytics'

// Docs pages (English only) share the landing's English social card.
const ALT = 'dotai: configure once, adjust per project'

// What a search result and a social card call a written page, by page id. The sidebar and the heading keep the short
// frontmatter title, which only means something inside the docs.
const SEARCH_TITLES: Record<string, string> = {
  docs: 'Documentation: config for AI coding agents',
  'docs/getting-started/install': 'Install dotai on macOS, Linux or Windows',
  'docs/getting-started/first-run': 'First run: create a pack and install it isolated',
  'docs/getting-started/doctor': 'Check your setup with dotai doctor',
  'docs/guides/agents': 'Claude Code, Antigravity CLI and OpenCode setup',
  'docs/guides/packs': 'Config packs for AI coding agents',
  'docs/guides/profiles': 'Per-project agent config with profiles',
  'docs/guides/safety': 'Dry runs, backups, restore and hooks',
  'docs/guides/troubleshooting': 'Troubleshooting dotai errors and refusals',
  'docs/guides/ui': 'Web UI to plan, install and restore',
  'docs/guides/uninstall': 'Uninstall dotai and undo its changes',
  'docs/guides/updating': 'Update dotai, your packs and installs',
  'docs/concepts/layers': 'Layered agent config: base, variant, profile',
  'docs/concepts/pack': 'Pack format: layout and dotai.yaml manifest',
  'docs/concepts/profiles': 'Profiles, user scope and project scope',
  'docs/concepts/safety-model': 'Safety model: plan, backup, restore, isolation',
  'docs/concepts/where-dotai-writes': 'What dotai writes where: every file and folder',
}

export const onRequest = defineRouteMiddleware((context) => {
  const { starlightRoute } = context.locals
  const image = new URL('/og/og-en.png', context.site ?? 'https://dotai.lartweib.com').href

  // The page says what it is, not which tools built it: no `generator` meta for Astro or Starlight.
  // The viewport covers the notch like the landing's, and the browser chrome takes the ground's colour.
  starlightRoute.head = starlightRoute.head
    .filter((h) => !(h.tag === 'meta' && h.attrs?.name === 'generator'))
    .map((h) => {
      if (h.tag === 'meta' && h.attrs?.name === 'viewport')
        return { ...h, attrs: { ...h.attrs, content: 'width=device-width, initial-scale=1, viewport-fit=cover' } }
      // Open Graph wants language_TERRITORY, as on the landing.
      if (h.tag === 'meta' && h.attrs?.property === 'og:locale') return { ...h, attrs: { ...h.attrs, content: 'en_US' } }
      return h
    })
  const searchTitle = SEARCH_TITLES[starlightRoute.id]
  if (searchTitle) {
    // The titles that name dotai themselves do not repeat it.
    const full = searchTitle.includes('dotai') ? searchTitle : `${searchTitle} · dotai`
    for (const h of starlightRoute.head) {
      if (h.tag === 'title') h.content = full
      if (h.tag === 'meta' && h.attrs?.property === 'og:title') h.attrs.content = full.replace(/ · dotai$/, '')
    }
  }
  starlightRoute.head.push(
    { tag: 'meta', attrs: { name: 'theme-color', content: '#f7f8fb', media: '(prefers-color-scheme: light)' } },
    { tag: 'meta', attrs: { name: 'theme-color', content: '#1a1d25', media: '(prefers-color-scheme: dark)' } },
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
    { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
    { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
    { tag: 'meta', attrs: { property: 'og:image:alt', content: ALT } },
  )
  if (import.meta.env.PROD) starlightRoute.head.push({ tag: 'script', attrs: { defer: true, src: beacon.src, 'data-cf-beacon': beacon.data } })
})
