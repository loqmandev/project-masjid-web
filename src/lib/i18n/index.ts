import { ms } from './ms'
import { en } from './en'

export type Locale = 'ms' | 'en'
export const t = (locale: Locale) => locale === 'ms' ? ms : en
export const HOME_ALTERNATES = { ms: '/', en: '/en' } as const
export const FEATURES_ALTERNATES = { ms: '/ciri', en: '/en/features' } as const
export const DOWNLOAD_ALTERNATES = { ms: '/muat-turun', en: '/en/download' } as const
export const IBADAH_ALTERNATES = { ms: '/jejak-ibadah', en: '/en/jejak-ibadah' } as const
export const PARTNERS_ALTERNATES = { ms: '/rakan', en: '/en/partners' } as const
export const ABOUT_ALTERNATES = { ms: '/tentang', en: '/en/about' } as const
/** Contributions to app development. /support is the help page. */
export const SUPPORT_ALTERNATES = { ms: '/sokong', en: '/en/support-us' } as const
/** The English policy keeps its original URL; /privasi is its Malay twin. */
export const PRIVACY_ALTERNATES = { ms: '/privasi', en: '/privacy' } as const
/** Retired in 2026-12: /kolaborasi and /en/collaboration 301 to the Partners pages. */
export const LEGACY_COLLABORATION_REDIRECTS = { '/kolaborasi': '/rakan', '/en/collaboration': '/en/partners' } as const
const MS_PATHS: ReadonlySet<string> = new Set(['/', '/ciri', '/muat-turun', '/panduan-tren', '/jejak-ibadah', '/rakan', '/tentang', '/privasi', '/sokong'])

// Blog posts (JM-006) are written in Malay and have no English version.
const isBlog = (path: string) => path === '/blog' || path.startsWith('/blog/')

export function localeForPath(path: string): Locale {
  path = path.replace(/\/+$/, '') || '/'
  return MS_PATHS.has(path) || isBlog(path) ? 'ms' : 'en'
}

export function htmlLangForPath(path: string) {
  path = path.replace(/\/+$/, '') || '/'
  if (isBlog(path)) return 'ms'
  if (MS_PATHS.has(path)) return 'ms'
  if ([FEATURES_ALTERNATES, DOWNLOAD_ALTERNATES, IBADAH_ALTERNATES].some(pair => pair.en === path)) return 'en'
  if (path === '/en' || path === '/en/partners' || path === '/en/about' || path === '/en/support-us') return 'en'
  // JM Wishlist pages (JM-008) are written in Malay.
  if (path.startsWith('/wishlist/')) return 'ms'
  return 'en-MY'
}

export function twinForPath(path: string) {
  path = path.replace(/\/+$/, '') || '/'
  for (const pair of [HOME_ALTERNATES, FEATURES_ALTERNATES, DOWNLOAD_ALTERNATES, IBADAH_ALTERNATES, PARTNERS_ALTERNATES, ABOUT_ALTERNATES, PRIVACY_ALTERNATES, SUPPORT_ALTERNATES]) {
    if (path === pair.ms) return pair.en
    if (path === pair.en) return pair.ms
  }
  return undefined
}
