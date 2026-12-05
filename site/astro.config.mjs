import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightLinksValidator from 'starlight-links-validator'

// The build fails on a broken internal link or anchor (starlight-links-validator).
export default defineConfig({
  site: 'https://dotai.lartweib.com',
  integrations: [
    starlight({
      title: 'dotai',
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        es: { label: 'Español', lang: 'es' },
      },
      plugins: [starlightLinksValidator()],
      sidebar: [{ label: 'Docs', items: [{ autogenerate: { directory: 'docs' } }] }],
    }),
  ],
})
