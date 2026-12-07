import { readFile } from 'node:fs/promises'
import { defineCollection } from 'astro:content'
import type { Loader } from 'astro/loaders'
import { docsLoader } from '@astrojs/starlight/loaders'
import { docsSchema } from '@astrojs/starlight/schema'

// CHANGELOG.md at the repository root, read at build time and never copied into site/. The page
// supplies its own title, so the file's own "# Changelog" line is dropped.
const changelogLoader: Loader = {
  name: 'changelog-loader',
  load: async ({ store, renderMarkdown, watcher, parseData }) => {
    const file = new URL('../../CHANGELOG.md', import.meta.url)
    const sync = async () => {
      const body = (await readFile(file, 'utf8')).replace(/^# Changelog\s*/, '')
      const data = await parseData({ id: 'changelog', data: {} })
      store.set({ id: 'changelog', data, body, rendered: await renderMarkdown(body) })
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
