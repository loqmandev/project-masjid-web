// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { aboutPageEnabled, COMPANY, operatorLine, partnerProfileUrl, PRINCIPLES, PRINCIPLES_CLOSING } from './company'
import { LEGACY_COLLABORATION_REDIRECTS, htmlLangForPath, localeForPath, twinForPath } from './i18n'
import { PARTNERS_COPY } from './partners-copy'
import { formatDate } from './social-proof'
import Partners from '@/components/Partners'
import About from '@/components/About'
import BlogTeaser from '@/components/BlogTeaser'
import Hero from '@/components/Hero'
import Reviews from '@/components/Reviews'
import TrustStrip from '@/components/TrustStrip'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
afterEach(cleanup)
const stats = JSON.parse(readFileSync('src/lib/fixtures/public-stats.json', 'utf8'))
// What a text extractor sees: tags dropped, nothing inserted between neighbours.
const text = (html: string) => html.replace(/<[^>]+>/g, '')

describe('footer operator line', () => {
  it('is the approved text in both languages', () => {
    expect(operatorLine('ms')).toBe('Jejak Masjid dikendalikan oleh Jejak Manfaat Digital Solutions (SSM 202603263114). Pengasas: Loqman Al Hakim Aripin.')
    expect(operatorLine('en')).toBe('Jejak Masjid is operated by Jejak Manfaat Digital Solutions (SSM 202603263114). Founder: Loqman Al Hakim Aripin.')
  })
})

describe('home page text bugs', () => {
  it('never runs the Maghrib time into the streak number ("7:0712")', () => {
    const html = renderToStaticMarkup(createElement(Hero, { locale: 'en' }))
    const plain = text(html)
    expect(plain).not.toContain('7:0712')
    expect(plain).toContain('Maghrib 7:07 12')
    // No letter or digit glued to a different kind inside the decorative widgets (names vs times).
    expect(plain).not.toMatch(/[A-Za-z]\d/)
  })
  it('keeps decorative line codes out of the blog teaser text ("KJKGPYAGSPMRKBKD")', () => {
    for (const locale of ['ms', 'en'] as const) {
      const plain = text(renderToStaticMarkup(createElement(BlogTeaser, { locale })))
      expect(plain).not.toMatch(/KJ|KGPY|SPMR|KBKD/)
      expect(plain).not.toMatch(/[A-Z]{6,}/)
    }
  })
  it('separates the reviewer name from the store and dates every review with a year', () => {
    const { container } = render(createElement(Reviews, { locale: 'en' }))
    expect(container.textContent).not.toContain('goldenrayedlilyApp Store')
    expect(container.textContent).toContain('goldenrayedlily App Store')
    for (const figure of container.querySelectorAll('figcaption')) expect(figure.textContent).toMatch(/\b20\d\d\b/)
    expect(container.textContent).toContain('5 May 2026')
  })
  it('states the refreshed ratings word for word in both languages', () => {
    const ms = render(createElement(TrustStrip, { locale: 'ms' })).container.textContent!
    expect(ms).toContain('4.8 ★ · 53 penilaian App Store')
    expect(ms).toContain('4.8 ★ · 71 ulasan Google Play')
    expect(ms).toContain('Disemak 11 Disember 2026')
    cleanup()
    const en = render(createElement(TrustStrip, { locale: 'en' })).container.textContent!
    expect(en).toContain('4.8 ★ · 53 App Store ratings')
    expect(en).toContain('4.8 ★ · 71 Google Play reviews')
    expect(en).toContain('Checked 11 December 2026')
  })
})

describe('formatDate', () => {
  it('always includes the year, in the page language', () => {
    expect(formatDate('2026-12-11', 'ms')).toBe('11 Disember 2026')
    expect(formatDate('2026-12-11', 'en')).toBe('11 December 2026')
    expect(formatDate('2026-05-05', 'en')).toBe('5 May 2026')
  })
  it('passes through anything that is not an ISO date', () => {
    expect(formatDate('July 29', 'en')).toBe('July 29')
  })
})

const OLD_PRINCIPLE_FRAGMENTS = ['Amanah', 'Ikhlas', 'Untuk semua', 'Lokasi hanya digunakan', 'Location is used only', 'Kunjungan hanya dikira selepas sekurang-kurangnya', 'A visit counts only after at least', 'Free to use, for masjid', 'Percuma digunakan, untuk masjid']

describe('Partners page', () => {
  for (const locale of ['ms', 'en'] as const) it(`renders the approved structure in ${locale}`, () => {
    const copy = PARTNERS_COPY[locale].partners
    const { container } = render(createElement(Partners, { locale, stats }))
    expect(container.querySelector('h1')!.textContent).toBe(copy.hero)
    expect(container.querySelector('a[href="/stesen/masjid-jamek"]')).toBeTruthy()
    expect(container.textContent).not.toMatch(/which states our visitors pray in|We set up the challenge|15 minutes at the masjid/)

    expect(container.querySelectorAll('ol > li')).toHaveLength(4)
    expect(container.textContent).toContain(copy.who)
    expect(container.textContent).toContain(copy.closing)
    expect(container.textContent).toContain(COMPANY.address[0])
    expect(container.textContent).toContain('PPAM Seruling, Jalan Seruling P5A/5, Presint 5, 62200 Putrajaya, W.P. Putrajaya')
    if (locale === 'ms') {
      expect(container.textContent).toContain('Misi 100,000 KM')
      expect(container.textContent).toContain('Dalam perancangan')
      expect(container.textContent).toContain('garis lurus')
      expect(container.textContent).toContain('Rekod kunjungan individu tidak dikongsi')
      expect(container.querySelector('a[download]')?.getAttribute('href')).toBe('/rakan-2026/Panduan-JM.pdf')
      expect(container.textContent).toContain('tiada yuran')
      const buttons = [...container.querySelectorAll('button[aria-pressed]')]
      expect(buttons.map(b => b.textContent)).toEqual(['Kempen','Produk','Kandungan','Komuniti & CSR','Teknologi'])
      for (const button of buttons) {
        fireEvent.click(button)
        expect(button.getAttribute('aria-pressed')).toBe('true')
        fireEvent.click(container.querySelector('#choose')!)
        const message=container.querySelector('textarea')!
        expect(message.value).toContain(container.querySelector('#idea-title')!.textContent!)
        fireEvent.change(message,{target:{value:message.value.split('\n')[0]+'\nA & B + C?'}})
        for (const [id,key] of [['wa','text'],['email','body']]) {
          const url=new URL(container.querySelector('#'+id)!.getAttribute('href')!)
          expect(url.searchParams.get(key)).toBe(message.value)
        }
      }
      fireEvent.click(container.querySelector('#misi a')!)
      expect(container.querySelector('textarea')!.value).toContain('Misi 100,000 KM')
      expect(container.querySelector('textarea')!.value).toContain('A & B + C?')
    } else {
      for (const principle of PRINCIPLES[locale]) expect(container.textContent).toContain(principle.body)
      for (const principle of PRINCIPLES[locale]) expect(container.textContent).toContain(principle.name)
      expect(container.textContent).toContain(PRINCIPLES_CLOSING[locale])
      expect(PRINCIPLES[locale]).toHaveLength(4)
    }
    for (const gone of OLD_PRINCIPLE_FRAGMENTS) expect(container.textContent).not.toContain(gone)
    if (locale === "en") expect(container.querySelectorAll('section[aria-labelledby="ways-heading"] article')).toHaveLength(3)
    expect(container.querySelector(`a[href="${COMPANY.whatsapp}"]`)).toBeTruthy()
    expect(container.querySelector(`a[href="${COMPANY.phoneTel}"]`)).toBeTruthy()
    expect(container.querySelector('#angka time')).toBeTruthy()
    expect(container.querySelector('a[href="#maklumat-syarikat"]')!.textContent).toBe(copy.contact)
    expect(container.textContent).not.toMatch(/RM\s?\d|\bMYR\b/)
  })
  for (const draft of ['Assalamualaikum Loqman, saya ada idea.', 'A'.repeat(1200)]) {
    it(`preserves a custom ${draft.length}-character draft when switching topics`, () => {
      const { container } = render(createElement(Partners, { locale: 'ms', stats }))
      const message = container.querySelector('textarea')!
      fireEvent.change(message, { target: { value: draft } })
      fireEvent.click(container.querySelector('#misi a')!)
      fireEvent.click(container.querySelector('#choose')!)
      expect(message.value).toBe(draft)
      expect(new URL(container.querySelector('#wa')!.getAttribute('href')!).searchParams.get('text')).toBe(draft)
    })
  }
  it('keeps the existing draft when a longer greeting would overflow', () => {
    const { container } = render(createElement(Partners, { locale: 'ms', stats }))
    const message = container.querySelector('textarea')!
    fireEvent.click(container.querySelector('#misi a')!)
    const draft = (message.value + '\n').padEnd(1200, 'x')
    fireEvent.change(message, { target: { value: draft } })
    fireEvent.click(container.querySelector('#choose')!)
    expect(message.value).toBe(draft)
  })
  it('hides the PDF button while no profile is uploaded, and links it once there is one', () => {
    const { container } = render(createElement(Partners, { locale: 'en', stats }))
    expect(container.textContent).not.toContain('Download partner profile')
    expect(partnerProfileUrl('en')).toBeNull()
    expect(partnerProfileUrl('ms', { ms: ' /files/profil.pdf ', en: '' })).toBe('/files/profil.pdf')
    expect(partnerProfileUrl('en', { ms: '/x.pdf', en: '   ' })).toBeNull()
  })
  it('reuses the "Dipaparkan di" press links', () => {
    const { container } = render(createElement(Partners, { locale: 'ms', stats }))
    expect(container.textContent).toContain('Dipaparkan di')
    expect(container.textContent).toContain('Siakap Keli')
  })
})

describe('About page (unpublished)', () => {
  it('is on only for the exact string "true"', () => {
    expect(aboutPageEnabled({})).toBe(false)
    for (const value of ['', 'false', 'TRUE', '1', true, undefined]) expect(aboutPageEnabled({ ABOUT_PAGE_ENABLED: value })).toBe(false)
    expect(aboutPageEnabled({ ABOUT_PAGE_ENABLED: 'true' })).toBe(true)
  })
  it('is off in the production config and absent from the sitemap and links', () => {
    expect(readFileSync('wrangler.jsonc', 'utf8')).not.toContain('ABOUT_PAGE_ENABLED')
    expect(readFileSync('public/sitemap-pages.xml', 'utf8')).not.toMatch(/tentang|\/en\/about/)
    for (const file of ['Header', 'Footer', 'Homepage']) expect(readFileSync(`src/components/${file}.tsx`, 'utf8')).not.toMatch(/tentang|\/en\/about/)
  })
  for (const locale of ['ms', 'en'] as const) it(`renders vision, mission, values, placeholders and company details in ${locale}`, () => {
    const copy = PARTNERS_COPY[locale].about
    const { container } = render(createElement(About, { locale }))
    expect(container.textContent).toContain(copy.vision)
    expect(container.textContent).toContain(copy.mission)
    for (const principle of PRINCIPLES[locale]) expect(container.textContent).toContain(principle.body)
    for (const principle of PRINCIPLES[locale]) expect(container.textContent).toContain(principle.name)
    expect(container.textContent).toContain(PRINCIPLES_CLOSING[locale])
    expect(PRINCIPLES[locale]).toHaveLength(4)
    for (const gone of OLD_PRINCIPLE_FRAGMENTS) expect(container.textContent).not.toContain(gone)
    expect(container.querySelector('[data-placeholder="founder"]')).toBeTruthy()
    expect(container.textContent).toContain(COMPANY.operator)
  })
})

describe('routes', () => {
  it('redirects the retired collaboration pages to Partners', () => {
    expect(LEGACY_COLLABORATION_REDIRECTS).toEqual({ '/kolaborasi': '/rakan', '/en/collaboration': '/en/partners' })
    expect(readFileSync('src/routes/kolaborasi.tsx', 'utf8')).toMatch(/redirect\(\{ href: '\/rakan', statusCode: 301/)
    expect(readFileSync('src/routes/en_.collaboration.tsx', 'utf8')).toMatch(/redirect\(\{ href: '\/en\/partners', statusCode: 301/)
  })
  it('knows each new page language and twin', () => {
    expect(localeForPath('/rakan')).toBe('ms')
    expect(localeForPath('/en/partners')).toBe('en')
    expect(htmlLangForPath('/tentang')).toBe('ms')
    expect(twinForPath('/rakan')).toBe('/en/partners')
    expect(twinForPath('/en/about')).toBe('/tentang')
    expect(twinForPath('/kolaborasi')).toBeUndefined()
  })
  it('lists the Partners pages with matching hreflang in the sitemap', () => {
    const sitemap = readFileSync('public/sitemap-pages.xml', 'utf8')
    expect(sitemap).toContain('<loc>https://jejakmasjid.my/rakan</loc>')
    expect(sitemap).toContain('<loc>https://jejakmasjid.my/en/partners</loc>')
    expect(sitemap).not.toMatch(/kolaborasi|collaboration/)
  })
})

describe('ratingLabel', () => {
  it('orders count, store and unit per language', async () => {
    const { ratingLabel } = await import('./social-proof')
    expect(ratingLabel({ store: 'App Store', count: 53, unit: 'ratings' }, 'ms')).toBe('53 penilaian App Store')
    expect(ratingLabel({ store: 'Google Play', count: 71, unit: 'reviews' }, 'ms')).toBe('71 ulasan Google Play')
    expect(ratingLabel({ store: 'App Store', count: 53, unit: 'ratings' }, 'en')).toBe('53 App Store ratings')
  })
})
