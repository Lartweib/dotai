import { readFile } from 'node:fs/promises'
import { defineCollection } from 'astro:content'
import type { Loader } from 'astro/loaders'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'
import { plainText, safeLinks } from './changelog-safe.mjs'

// CHANGELOG.md at the repository root, read at build time and never copied into site/. The page
// supplies its own title, so the file's own "# Changelog" line is dropped.
const changelogLoader: Loader = {
  name: 'changelog-loader',
  load: async ({ store, renderMarkdown, watcher, parseData }) => {
    const file = new URL('../../CHANGELOG.md', import.meta.url)
    const sync = async () => {
      // A commit subject is free text and Markdown passes raw HTML through: keep the page to what Markdown itself makes.
      const body = plainText((await readFile(file, 'utf8')).replace(/^# Changelog\s*/, ''))
      const data = await parseData({ id: 'changelog', data: {} })
      const rendered = await renderMarkdown(body)
      store.set({ id: 'changelog', data, body, rendered: { ...rendered, html: safeLinks(rendered.html) } })
    }
    await sync()
    watcher?.add(file.pathname)
    watcher?.on('change', (path) => {
      if (path === file.pathname) void sync()
    })
  },
}

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  changelog: defineCollection({ loader: changelogLoader }),
}
