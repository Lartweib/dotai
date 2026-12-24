// /llms.txt (https://llmstxt.org): the docs as one list of links, built from the docs collection so that it
// follows the pages.
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { landing } from '../i18n/landing'

const sections = [
  ['Getting started', 'docs/getting-started/'],
  ['Guides', 'docs/guides/'],
  ['Concepts', 'docs/concepts/'],
  ['Command reference', 'docs/reference'],
] as const

export const GET: APIRoute = async ({ site }) => {
  // A draft is not in the built site.
  const docs = await getCollection('docs', (d) => !d.data.draft)
  const lines = ['# dotai', '', `> ${landing.en.meta.description}`]
  for (const [heading, prefix] of sections) {
    const pages = docs
      .filter((d) => d.id.startsWith(prefix))
      // The sidebar's order: a page without one goes last, and ties go by address (the reference pages, index first).
      .sort((a, b) => (a.data.sidebar.order ?? Number.MAX_VALUE) - (b.data.sidebar.order ?? Number.MAX_VALUE) || a.id.localeCompare(b.id))
    lines.push('', `## ${heading}`, '')
    for (const d of pages) {
      if (!d.data.description) throw new Error(`llms.txt: ${d.id} has no description in its frontmatter`)
      lines.push(`- [${d.data.title}](${new URL(`/${d.id}/`, site)}): ${d.data.description}`)
    }
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
