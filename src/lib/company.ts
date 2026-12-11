import type { Locale } from './i18n'
import { SITE } from './site'

/** Company details block, shared by the Partners and About pages (SPEC_partners-about-footer.md). */
export const COMPANY = {
  operator: 'Jejak Manfaat Digital Solutions',
  ssmNumber: '202603263114',
  ssmOldNumber: 'JM1051015-M',
  address: ['PPAM Seruling, Jalan Seruling P5A/5', 'Presint 5', '62200 Putrajaya', 'W.P. Putrajaya'],
  founder: 'Loqman Al Hakim Aripin',
  email: SITE.email,
  phoneDisplay: '+60 11-6623 9600',
  phoneTel: 'tel:+601166239600',
  whatsapp: 'https://wa.me/601166239600',
} as const

export const ssmLine = () => `${COMPANY.ssmNumber} (${COMPANY.ssmOldNumber})`

/** Footer operator line, every page, in the page's language. */
export function operatorLine(locale: Locale) {
  return locale === 'ms'
    ? `Jejak Masjid dikendalikan oleh ${COMPANY.operator} (SSM ${COMPANY.ssmNumber}). Pengasas: ${COMPANY.founder}.`
    : `Jejak Masjid is operated by ${COMPANY.operator} (SSM ${COMPANY.ssmNumber}). Founder: ${COMPANY.founder}.`
}

/**
 * Partner profile PDFs. PLACEHOLDER: the owner has not supplied the two files yet.
 * While a value is empty the download button is hidden rather than linked to a 404.
 */
export const PARTNER_PROFILE_PDF: Record<Locale, string> = { ms: '', en: '' }

export const partnerProfileUrl = (locale: Locale, files: Record<Locale, string> = PARTNER_PROFILE_PDF) => {
  const url = files[locale].trim()
  return url === '' ? null : url
}

/** The About page is built but unpublished: only the exact string "true" turns it on. */
export const aboutPageEnabled = (env: { ABOUT_PAGE_ENABLED?: unknown }) => env.ABOUT_PAGE_ENABLED === 'true'

/** Shared principles, reused by Partners and About. */
export const PRINCIPLES: Record<Locale, readonly { name: string; body: string }[]> = {
  ms: [
    { name: 'Amanah', body: 'Lokasi hanya digunakan semasa pengguna mendaftar masuk dan melengkapkan kunjungan, tidak sekali-kali di latar belakang. Rakan kongsi hanya melihat jumlah keseluruhan, bukan individu.' },
    { name: 'Jujur', body: 'Kunjungan hanya dikira selepas sekurang-kurangnya 10 minit di lokasi. Setiap angka yang kami terbitkan disertakan tarikh, dan angka kecil tidak dipaparkan.' },
    { name: 'Ikhlas', body: 'Tiada wang tunai, syiling atau nilai tebus bagi solat. Penaja membiayai program dan hadiah, bukan ibadah.' },
    { name: 'Untuk semua', body: 'Percuma digunakan, untuk masjid dan surau di setiap negeri, di tempat sendiri atau ketika bermusafir.' },
  ],
  en: [
    { name: 'Amanah', body: 'Location is used only when someone checks in and completes a visit, never in the background. Partners see totals, never people.' },
    { name: 'Jujur', body: 'A visit counts only after at least 10 minutes on site. Every figure we publish carries a date, and small numbers are hidden.' },
    { name: 'Ikhlas', body: 'No cash, coins or redeemable value for prayer. Sponsors fund programmes and prizes, not worship.' },
    { name: 'Untuk semua', body: 'Free to use, for masjid and surau in every state, at home or when travelling.' },
  ],
}
