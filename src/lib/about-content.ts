import type { Locale } from './i18n'

/**
 * About page content the owner has not supplied yet. PLACEHOLDERS ONLY: nothing here is a fact about the
 * founder or the launch. Replace each value (empty string = not supplied) before enabling ABOUT_PAGE_ENABLED.
 * Brief: founder story 120-180 words, a photo, a one-paragraph bio, the launch month.
 */
export const ABOUT_CONTENT: {
  founderStory: Record<Locale, string>
  founderBio: Record<Locale, string>
  founderPhoto: { src: string; alt: Record<Locale, string> }
  launchMonth: Record<Locale, string>
} = {
  founderStory: { ms: '', en: '' },
  founderBio: { ms: '', en: '' },
  founderPhoto: { src: '', alt: { ms: '', en: '' } },
  launchMonth: { ms: '', en: '' },
}

export const ABOUT_PLACEHOLDER = {
  ms: 'Kandungan ini akan dibekalkan oleh pengasas.',
  en: 'The founder will supply this content.',
} as const
