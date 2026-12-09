import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import starlightLinksValidator from 'starlight-links-validator'
import { satteri } from '@astrojs/markdown-satteri'
import { dotaiDark, dotaiLight } from './code-themes.mjs'

// The landing (`src/pages/index.astro`, `src/pages/es/index.astro`) and the 404 page are custom Astro pages.
// Starlight owns /docs/ and /es/docs/, so the build fails on a broken internal link or anchor there
// (starlight-links-validator); the landing is outside its reach and linked to by hand.
export default defineConfig({
  site: 'https://dotai.lartweib.com',
  // Quotes and ellipses stay typographic; dashes do not: a flag is two hyphens, and "--dry-run" must survive
  // wherever a help text or a guide writes one outside a code span.
  markdown: { processor: satteri({ features: { smartPunctuation: { dashes: false } } }) },
  integrations: [
    starlight({
      title: 'dotai',
      titleDelimiter: '·',
      // One locale: the docs are English only, so Starlight shows no language picker. The Spanish
      // landing (/es/) and the Spanish 404 are custom pages outside Starlight.
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
      },
      // The mark sits next to the word "dotai", so the image says nothing of its own.
      logo: {
        light: './src/assets/logo-mark.svg',
        dark: './src/assets/logo-mark-dark.svg',
        alt: '',
      },
      favicon: '/favicon.svg',
      head: [
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
      ],
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Lartweib/dotai' }],
      customCss: ['./src/styles/fonts.css', './src/styles/docs.css', './src/styles/theme-transition.css'],
      components: {
        Hero: './src/components/docs/Hero.astro',
        MarkdownContent: './src/components/docs/MarkdownContent.astro',
        Footer: './src/components/docs/Footer.astro',
        Search: './src/components/docs/Search.astro',
        ThemeSelect: './src/components/docs/ThemeSelect.astro',
      },
      // Code is set in the dotai palette, without a window frame: a command is not a window.
      expressiveCode: {
        themes: [dotaiDark, dotaiLight],
        defaultProps: { frame: 'none' },
        styleOverrides: { borderRadius: '7px' },
      },
      // The landing owns the 404 page, in its own visual language (src/pages/404.astro).
      disable404Route: true,
      routeMiddleware: './src/routeData.ts',
      plugins: [
        starlightLinksValidator({
          exclude: [
            '/', // the English landing is a custom page (src/pages/index.astro), invisible to the validator
            '/es/', // the Spanish landing, likewise custom
            '/privacy/', // the privacy pages, likewise custom (src/pages/privacy.astro, src/pages/es/privacy.astro)
            '/es/privacy/',
            '/docs/changelog/', // custom page (src/pages/docs/changelog.astro) rendering CHANGELOG.md
          ],
        }),
      ],
      sidebar: [
        { label: 'Docs home', link: '/docs/' },
        {
          label: 'Getting started',
          items: [{ autogenerate: { directory: 'docs/getting-started' } }],
        },
        {
          label: 'Guides',
          items: [{ autogenerate: { directory: 'docs/guides' } }],
        },
        {
          label: 'Concepts',
          items: [{ autogenerate: { directory: 'docs/concepts' } }],
        },
        {
          // 21 command pages: closed until you are in one.
          label: 'Reference',
          collapsed: true,
          items: [
            { autogenerate: { directory: 'docs/reference' } },
            { label: 'Changelog', link: '/docs/changelog/' },
          ],
        },
      ],
    }),
  ],
})
