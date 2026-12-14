import type { Locale } from './i18n'
import { SITE } from './site'

/** Company details block, shared by the Partners and About pages (SPEC_partners-about-footer.md). */
export const COMPANY = {
  operator: 'Jejak Manfaat Digital Solutions',
  ssmNumber: '202603263114',
  ssmOldNumber: 'JM1051015-M',
  address: ['PPAM Seruling, Jalan Seruling P5A/5, Presint 5, 62200 Putrajaya, W.P. Putrajaya'],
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
    { name: 'Hadir', body: 'Kunjungan kempen hanya dikira selepas 15 minit di masjid, jadi setiap angka bermakna seseorang benar-benar singgah, bukan sekadar lalu.' },
    { name: 'Mudah', body: 'Anda tetapkan matlamat dan hadiah. Kami sediakan kempen dalam aplikasi, menjalankannya dan menghantar jumlah keseluruhan kepada anda.' },
    { name: 'Jujur', body: 'Setiap kunjungan kempen disemak di masjid, dan kunjungan yang meragukan disemak semula sebelum dikira. Setiap angka yang kami terbitkan disertakan tarikh, dan angka kecil tidak dipaparkan.' },
    { name: 'Tepat', body: 'Sebelum kempen bermula, kami tunjukkan negeri tempat pengunjung kami bersolat, supaya anda boleh menilai kesesuaiannya.' },
  ],
  en: [
    { name: 'Hadir · Real presence', body: 'A campaign visit counts only after 15 minutes at the masjid, so every number means someone stayed, not just passed by.' },
    { name: 'Mudah · Easy to run', body: 'You set the goal and the prizes. We set up the campaign in the app, run it and send you the totals.' },
    { name: 'Jujur · Trustworthy', body: 'Every campaign visit is checked at the masjid, and doubtful ones are reviewed before they count. Every figure we publish carries a date, and small numbers are hidden.' },
    { name: 'Tepat · The right audience', body: 'Before a campaign starts, we show you which states our visitors pray in, so you can judge the fit.' },
  ],
}

export const PRINCIPLES_CLOSING: Record<Locale, string> = {
  ms: 'Tiada wang tunai atau nilai tebus bagi solat: penaja membiayai program dan hadiah, bukan ibadah. Rakan kongsi hanya melihat jumlah keseluruhan, bukan individu.',
  en: 'We give no cash or redeemable value for prayer: sponsors fund programmes and prizes, not worship. Partners see totals, never individual people.',
}
