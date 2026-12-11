import { APP_STORE_URL } from './site'
import type { Locale } from './i18n'

/** Reviews verified 2026-10-14 (source: .hermes/plans/2026-10-14_095052-website-revamp.md); store ratings
 * refreshed by the owner 2026-12-11 (SPEC_partners-about-footer.md).
 * Keep spelling, displayed dates and store/region attribution verbatim.
 * The owner must refresh this evidence before deployment. */
const PLAY_MY = 'https://play.google.com/store/apps/details?id=my.lonasoft.jejakmasjidmobile&hl=en&gl=MY'

export const STORE_RATINGS = [
  { store: 'App Store', locale: 'Malaysia', score: 4.8, count: 53, unit: 'ratings', sourceUrl: APP_STORE_URL, fetchedAt: '2026-12-11' },
  { store: 'Google Play', locale: 'MY listing', score: 4.8, count: 71, unit: 'reviews', sourceUrl: PLAY_MY, fetchedAt: '2026-12-11' },
] as const

/** Dates are ISO (YYYY-MM-DD). The App Store showed the two App Store reviews without a year when they were
 * captured on 2026-10-14, which it only does for the current year, so they are 2026. */
export const REVIEWS = [
  { name: 'Pakracle', store: 'App Store', date: '2026-07-22', quote: 'Easy and usefull for all to istiqamah especially to muslim man', sourceUrl: APP_STORE_URL },
  { name: 'Zulzaim Hilmee', store: 'Google Play', date: '2026-07-29', quote: 'Good apps for travellers and Muslim journey.', sourceUrl: PLAY_MY },
  { name: 'Thariq Aiman', store: 'Google Play', date: '2026-05-12', quote: 'One of the best app out there. It keeps track on what mosque or surau you pray and also rewards you to keep praying to surau or mosque.', sourceUrl: PLAY_MY },
  { name: 'goldenrayedlily', store: 'App Store', date: '2026-05-05', quote: 'This app features a live contest which users can participate as challengers.', sourceUrl: APP_STORE_URL },
] as const

export const MEDIA = [
  { publisher: 'Siakap Keli', author: 'Azizah Najib', date: '8 April 2026', headline: 'Fenomena Jejak Masjid Jadi Perhatian, Ada Yang Dah Lawat 88 Masjid', sourceUrl: 'https://siakapkeli.my/articles/fenomena-jejak-masjid-jadi-perhatian-ada-yang-dah-lawat-88-masjid' },
  { publisher: 'Waktu Solat Malaysia', author: 'Shaifullah', date: '2 April 2026', headline: 'Lelaki Bangunkan Aplikasi ‘Jejak Masjid’, Tarik Minat Anak Muda ‘Hunting’ Pahala & Istiqamah Solat Berjemaah', sourceUrl: 'https://www.waktusolat.digital/inspirasi-islam/aplikasi-jejak-masjid' },
] as const

/** "53 penilaian App Store" (ms) / "53 App Store ratings" (en): the count, then the store and the unit in each language's order. */
export function ratingLabel(rating: { store: string; count: number; unit: 'ratings' | 'reviews' }, locale: Locale) {
  const unit = locale === 'ms' ? (rating.unit === 'ratings' ? 'penilaian' : 'ulasan') : rating.unit
  return locale === 'ms' ? `${rating.count} ${unit} ${rating.store}` : `${rating.count} ${rating.store} ${unit}`
}

/** One date format everywhere, always with the year: "11 Disember 2026" / "11 December 2026". */
export function formatDate(iso: string, locale: Locale) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return iso
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
  return new Intl.DateTimeFormat(locale === 'ms' ? 'ms-MY' : 'en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}
