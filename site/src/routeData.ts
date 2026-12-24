import { defineRouteMiddleware } from '@astrojs/starlight/route-data'
import { beacon } from './analytics'

// Docs pages (English only) share the landing's English social card.
const ALT = 'dotai: configure once, adjust per project'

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
