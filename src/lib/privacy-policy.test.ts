import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import PrivacyPolicy from '@/components/PrivacyPolicy'
import PrivacyPolicyMs from '@/components/PrivacyPolicyMs'
import { PRIVACY_ALTERNATES, htmlLangForPath, twinForPath } from './i18n'
import { PRIVACY_UPDATED } from './privacy'

const text = (component: () => unknown) =>
  renderToStaticMarkup(createElement(component as never)).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')

const en = text(PrivacyPolicy)
const ms = text(PrivacyPolicyMs)

describe('privacy policy accuracy', () => {
  it('drops the statements the app no longer matches', () => {
    expect(en).not.toContain('never stored on our servers')
    expect(en).not.toContain('We do not track your location in the background')
    expect(en).not.toContain('we do not collect location outside a check-in or check-out')
    expect(en).not.toMatch(/do not collect sensitive personal information such as race, ethnicity, religious beliefs/)
    expect(en).not.toContain('no third-party tracking or analytics SDKs')
    expect(ms).not.toContain('SDK penjejakan atau analitik pihak ketiga')
    expect(en).not.toContain('rejected as suspicious')
    expect(ms).not.toContain('ditolak kerana mencurigakan')
  })
  it('names Sentry and RevenueCat with links to their privacy policies in both languages', () => {
    for (const markup of [renderToStaticMarkup(createElement(PrivacyPolicy)), renderToStaticMarkup(createElement(PrivacyPolicyMs))]) {
      expect(markup).toContain('<strong>Sentry</strong>')
      expect(markup).toContain('<strong>RevenueCat</strong>')
      expect(markup).toContain('href="https://sentry.io/privacy/"')
      expect(markup).toContain('href="https://www.revenuecat.com/privacy/"')
    }
    expect(en).toContain('The app contains no advertising or cross-app tracking SDKs.')
    expect(ms).toContain('Aplikasi ini tidak mengandungi SDK pengiklanan atau penjejakan merentas aplikasi.')
  })
  it('says motion data stays on the phone in both languages', () => {
    expect(en).toContain('This motion data is used only on your phone and is not sent to us.')
    expect(ms).toContain('Data pergerakan ini digunakan hanya pada telefon anda dan tidak dihantar kepada kami.')
  })
  it('describes background location, request-only lookups and religious practice in both languages', () => {
    expect(en).toContain('uses your location in the background only if you allow location access "Always" (iPhone) or "Allow all the time" (Android)')
    expect(en).toContain('We use it only to answer that request and do not store it.')
    expect(en).toContain('This information can reveal your religious practice.')
    expect(ms).toContain('menggunakan lokasi anda di latar belakang hanya jika anda membenarkan akses lokasi "Always" (iPhone) atau "Allow all the time" (Android)')
    expect(ms).toContain('Kami menggunakannya hanya untuk menjawab permintaan itu dan tidak menyimpannya.')
    expect(ms).toContain('Maklumat ini boleh menggambarkan amalan agama anda.')
  })
  it('describes Travel Mode as foreground-only and opt-in in both languages', () => {
    expect(en).toContain('It uses your location only while the app is open, never in the background, and it starts a trip only after you say yes.')
    expect(ms).toContain('Ia menggunakan lokasi anda hanya semasa aplikasi dibuka, tidak sekali-kali di latar belakang, dan ia memulakan perjalanan hanya selepas anda menjawab ya.')
  })
  it('gives the Travel Mode section a stable #travel-mode anchor on /privacy and /privasi', () => {
    for (const component of [PrivacyPolicy, PrivacyPolicyMs]) {
      const markup = renderToStaticMarkup(createElement(component))
      expect(markup.match(/id="travel-mode"/g)).toHaveLength(1)
      expect(markup).toMatch(/<p id="travel-mode"><strong>Travel Mode\.<\/strong>/)
    }
  })
  it('puts no list inside a paragraph: browsers move it out and React then reports error 418', () => {
    for (const component of [PrivacyPolicy, PrivacyPolicyMs]) {
      const markup = renderToStaticMarkup(createElement(component))
      expect(markup.split('<p').slice(1).filter(part => /<(ul|ol|div|table|h[1-6])\b/.test(part.split('</p>')[0]))).toEqual([])
    }
  })
  it('keeps the two language versions in the same section structure', () => {
    const headings = (component: () => unknown, tag: string) =>
      (renderToStaticMarkup(createElement(component as never)).match(new RegExp(`<${tag}>`, 'g')) ?? []).length
    for (const tag of ['h2', 'h3', 'li', 'p']) expect(headings(PrivacyPolicyMs, tag)).toBe(headings(PrivacyPolicy, tag))
  })
})

describe('privacy policy language twins', () => {
  it('pairs /privacy with the Malay /privasi page', () => {
    expect(PRIVACY_ALTERNATES).toEqual({ ms: '/privasi', en: '/privacy' })
    expect(twinForPath('/privacy')).toBe('/privasi')
    expect(twinForPath('/privasi')).toBe('/privacy')
    expect(htmlLangForPath('/privasi')).toBe('ms')
  })
  it('names CHIP and what is sent to it in both languages', () => {
    const en = renderToStaticMarkup(createElement(PrivacyPolicy))
    const ms = renderToStaticMarkup(createElement(PrivacyPolicyMs))
    for (const html of [en, ms]) expect(html).toContain('href="https://www.chip-in.asia/privacy-policy"')
    expect(en).toContain('we send your email address and contribution amount to CHIP')
    expect(ms).toContain('kami menghantar alamat e-mel dan jumlah sumbangan anda kepada CHIP')
  })
  it('shows the CHIP revision date on both pages and in the sitemap', () => {
    expect(PRIVACY_UPDATED).toEqual({ en: '28 December 2026', ms: '28 Disember 2026' })
    expect(readFileSync('src/routes/privacy.tsx', 'utf8')).toContain('updated={PRIVACY_UPDATED.en}')
    expect(readFileSync('src/routes/privasi.tsx', 'utf8')).toContain('updated={PRIVACY_UPDATED.ms}')
    const sitemap = readFileSync('public/sitemap-pages.xml', 'utf8')
    for (const path of ['/privacy', '/privasi']) {
      const entry = sitemap.match(new RegExp(`<loc>https://jejakmasjid\\.my${path}</loc>[\\s\\S]*?</url>`))![0]
      expect(entry).toContain('<lastmod>2026-12-28</lastmod>')
    }
  })
  it('lists both pages with hreflang in the sitemap', () => {
    const sitemap = readFileSync('public/sitemap-pages.xml', 'utf8')
    expect(sitemap).toContain('<loc>https://jejakmasjid.my/privasi</loc>')
    expect(sitemap.match(/hreflang="ms" href="https:\/\/jejakmasjid\.my\/privasi"/g)).toHaveLength(2)
  })
})