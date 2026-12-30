import { SITE, absoluteUrl } from './site'

type SeoInput = {
  /** Page title without the brand suffix. Omit on the homepage. */
  title?: string
  description?: string
  /** Site-root-relative path, e.g. `/privacy`. Used for the canonical URL. */
  path?: string
  image?: string
  /** Redirect/utility routes should not be indexed. */
  noindex?: boolean
  type?: 'website' | 'article'
  /** Overrides the OG/Twitter title when the share card should read differently. */
  socialTitle?: string
  alternates?: { ms: string; en: string }
  /** false = the title is used as is, without " | Jejak Masjid" (a planned search title that is long enough). */
  brand?: boolean
}

/**
 * Builds the `meta` + `links` arrays for a route's `head()`.
 * Every page gets a canonical URL, an OG card and a Twitter card.
 */
export function seo({
  title,
  description = SITE.description,
  path = '/',
  image,
  noindex = false,
  type = 'website',
  socialTitle,
  alternates,
  brand = true,
}: SeoInput = {}) {
  const fullTitle = title
    ? brand
      ? `${title} | ${SITE.name}`
      : title
    : `${SITE.name}: ${SITE.tagline}`
  const cardTitle = socialTitle ?? fullTitle
  const canonical = absoluteUrl(path)
  const english = alternates
    ? canonical === absoluteUrl(alternates.en)
    : /^\/(?:en(?:\/|$)|privacy$|support$)/.test(path)
  const artwork = image ?? (english ? SITE.ogImageEn : SITE.ogImage)
  const imageUrl = absoluteUrl(artwork)
  const isPassport = artwork === SITE.ogImage || artwork === SITE.ogImageEn
  const imageAlt = artwork === SITE.ogImage
    ? 'Pasport Masjid? Cari masjid berdekatan. Kumpul cop digital. Foto Masjid Wilayah Persekutuan dan pasport Jejak Masjid.'
    : artwork === SITE.ogImageEn
      ? 'A mosque passport? Find a mosque nearby. Collect digital stamps. A photo of Masjid Wilayah Persekutuan and the Jejak Masjid passport.'
      : title ?? SITE.name

  const meta: Array<Record<string, string>> = [
    { title: fullTitle },
    { name: 'description', content: description },
    {
      name: 'robots',
      content: noindex
        ? 'noindex, nofollow'
        : 'index, follow, max-image-preview:large',
    },

    { property: 'og:type', content: type },
    { property: 'og:site_name', content: SITE.name },
    { property: 'og:locale', content: alternates ? (canonical === absoluteUrl(alternates.ms) ? 'ms_MY' : 'en_US') : SITE.locale },
    { property: 'og:title', content: cardTitle },
    { property: 'og:description', content: description },
    { property: 'og:url', content: canonical },
    { property: 'og:image', content: imageUrl },
    ...(isPassport
      ? [
          { property: 'og:image:type', content: 'image/png' },
          { property: 'og:image:width', content: '1200' },
          { property: 'og:image:height', content: '630' },
        ]
      : []),
    { property: 'og:image:alt', content: imageAlt },

    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: cardTitle },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: imageUrl },
    { name: 'twitter:image:alt', content: imageAlt },
  ]

  return {
    meta,
    links: [
      { rel: 'canonical', href: canonical },
      ...(alternates ? [
        { rel: 'alternate', hrefLang: 'ms', href: absoluteUrl(alternates.ms) },
        { rel: 'alternate', hrefLang: 'en', href: absoluteUrl(alternates.en) },
        { rel: 'alternate', hrefLang: 'x-default', href: absoluteUrl(alternates.en) },
      ] : []),
    ],
  }
}

/** JSON-LD graph describing the organisation, the site and the mobile app. */
export function structuredData() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE.url}/#organization`,
        name: SITE.name,
        legalName: SITE.legalName,
        url: SITE.url,
        logo: absoluteUrl('/icon-512.png'),
        email: SITE.email,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE.url}/#website`,
        name: SITE.name,
        url: SITE.url,
        description: SITE.description,
        inLanguage: ['ms', 'en'],
        publisher: { '@id': `${SITE.url}/#organization` },
      },
      {
        '@type': 'MobileApplication',
        '@id': `${SITE.url}/#app`,
        name: SITE.storeName,
        alternateName: SITE.name,
        url: SITE.url,
        description: SITE.description,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'iOS, Android',
        image: absoluteUrl('/icon-512.png'),
        screenshot: [
          absoluteUrl('/screens/01-today.webp'),
          absoluteUrl('/screens/02-explore.webp'),
          absoluteUrl('/screens/04-prayer-circle.webp'),
        ],
        inLanguage: ['ms', 'en'],
        author: { '@id': `${SITE.url}/#organization` },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'MYR',
          availability: 'https://schema.org/InStock',
        },
      },
    ],
  }
}

/** FAQPage JSON-LD — lets the homepage FAQ qualify for rich results. */
export function faqStructuredData(
  items: ReadonlyArray<{ q: string; a: string }>,
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}
