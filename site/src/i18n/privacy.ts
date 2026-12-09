/*
 * Copy of the privacy and contact page, per locale. Every sentence is a fact checked against the built site:
 * no cookies are set (no script and no response sets one), no analytics, no form, and the only requests a page makes
 * go to the site itself. If that stops being true, this page changes in the same commit.
 */

export const contactEmail = 'a.federicodaniel@gmail.com'

const en = {
  lang: 'en',
  path: '/privacy/',
  title: 'Privacy and contact | dotai',
  description: 'What the dotai website collects (nothing of its own), where it is hosted, and how to reach the maintainer.',
  kicker: 'Privacy and contact',
  h1: 'What this site knows about you',
  lead: 'This page is about this website, dotai.lartweib.com, and nothing else.',
  sections: [
    {
      h: 'What the site collects',
      p: [
        'Nothing of its own. No cookies, no analytics, no ads, no forms, no accounts. A page asks only this site for what it needs: the fonts, the scripts and the docs search index are all served from here, not from another company.',
      ],
    },
    {
      h: 'What stays in your browser',
      p: [
        'If you switch between the light and the dark theme, your browser remembers the choice in its local storage. If you switch the language of the landing page, it saves where you were in session storage so the other language opens at the same place, and removes it as soon as that page reads it. In the docs, your browser keeps which sidebar sections are open and how far the sidebar is scrolled until you close the tab. It stays on your device; none of it is sent to us.',
      ],
    },
    {
      h: 'Hosting',
      p: [
        'The site is hosted on Cloudflare. Like any host, Cloudflare processes request logs (such as your IP address, the page you asked for and your browser) as the infrastructure provider that delivers and protects the site. dotai adds no analytics on top of that.',
        'Links to GitHub, the releases and the code open GitHub, which has its own policy. Nothing is sent there unless you follow the link.',
      ],
    },
    {
      h: 'Contact',
      p: ['Questions about this page, or anything else about dotai: {email}.', 'To report a security problem, see {security} or the repository\'s {policy}.'],
    },
  ],
  securityLabel: 'security.txt',
  policyLabel: 'security policy',
  home: 'dotai, home',
  other: { code: 'ES', href: '/es/privacy/', name: 'Español', lang: 'es' },
}

const es: typeof en = {
  lang: 'es',
  path: '/es/privacy/',
  title: 'Privacidad y contacto | dotai',
  description: 'Qué recoge el sitio de dotai (nada por su cuenta), dónde está alojado y cómo escribir a quien lo mantiene.',
  kicker: 'Privacidad y contacto',
  h1: 'Qué sabe este sitio de ti',
  lead: 'Esta página trata de este sitio web, dotai.lartweib.com, y de nada más.',
  sections: [
    {
      h: 'Qué recoge el sitio',
      p: [
        'Nada por su cuenta. No hay cookies, ni analítica, ni publicidad, ni formularios, ni cuentas. Cada página le pide a este sitio, y solo a él, lo que necesita: las tipografías, los scripts y el índice de búsqueda de la documentación se sirven desde aquí, no desde otra empresa.',
      ],
    },
    {
      h: 'Qué queda en tu navegador',
      p: [
        'Si cambias entre el tema claro y el oscuro, tu navegador recuerda la elección en su almacenamiento local. Si cambias el idioma de la página de inicio, guarda dónde estabas en el almacenamiento de sesión para que el otro idioma se abra en el mismo lugar, y lo borra en cuanto esa página lo lee. En la documentación, tu navegador guarda qué secciones del menú lateral están abiertas y cuánto está desplazado el menú hasta que cierres la pestaña. Todo queda en tu dispositivo; nada se nos envía.',
      ],
    },
    {
      h: 'Alojamiento',
      p: [
        'El sitio está alojado en Cloudflare. Como cualquier proveedor de alojamiento, Cloudflare procesa registros de las solicitudes (por ejemplo tu dirección IP, la página que pediste y tu navegador) como proveedor de la infraestructura que entrega y protege el sitio. dotai no agrega analítica por encima de eso.',
        'Los enlaces a GitHub, a las versiones y al código abren GitHub, que tiene su propia política. No se le envía nada a menos que sigas el enlace.',
      ],
    },
    {
      h: 'Contacto',
      p: ['Preguntas sobre esta página, o sobre cualquier otra cosa de dotai: {email}.', 'Para informar de un problema de seguridad, mira {security} o la {policy} del repositorio.'],
    },
  ],
  securityLabel: 'security.txt',
  policyLabel: 'política de seguridad',
  home: 'dotai, inicio',
  other: { code: 'EN', href: '/privacy/', name: 'English', lang: 'en' },
}

export const privacy = { en, es } as const
export type PrivacyLocale = keyof typeof privacy
