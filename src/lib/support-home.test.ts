import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import Homepage from '@/components/Homepage'
import SupportPage, { supportPageHead } from '@/components/SupportPage'
import Footer from '@/components/Footer'

let path = '/'
vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@tanstack/react-router', async original => ({
  ...await original<typeof import('@tanstack/react-router')>(),
  useLocation: ({ select }: { select: (l: { pathname: string }) => unknown }) => select({ pathname: path }),
}))

describe('contribution page', () => {
  for (const locale of ['ms', 'en'] as const) {
    it(`${locale}: local QR, exact preset choices, terms upfront, help still distinct`, () => {
      path = locale === 'ms' ? '/sokong' : '/en/support-us'
      const section = renderToStaticMarkup(createElement(SupportPage, { locale, chipEnabled: false })).split('<footer')[0]
      expect(section.match(/<h1/g)).toHaveLength(1)
      expect(section).toContain('mailto:admin@jejakmasjid.my')
      expect(section).toContain(locale === 'ms' ? 'Sokong pembangunan' : 'Support Jejak Masjid')
      const terms = locale === 'ms' ? 'Tiada bayaran balik' : 'Non-refundable'
      expect(section).toContain(terms)
      expect(section.indexOf(terms)).toBeLessThan(section.indexOf('src="/support/duitnow-41c96cdc.png"'))
      expect(section).toContain('download="Jejak-Masjid-DuitNow.png"')
      expect(section).toContain('JEJAK MANFAAT DIGITAL SOLUTIONS')
      expect(section).toContain('loading="lazy"')
      expect(section).toContain('CHIP')
      expect([...section.matchAll(/type="radio"[^>]*value="([^"]+)"/g)].map(m => m[1])).toEqual(['5','10','20','50','100','custom'])
      expect(section).toContain('Minimum RM5')
      expect(section).not.toContain('type="email"')
      expect(section).not.toContain('pay.chip-in.asia')
      expect(section).not.toContain('gate.chip-in.asia')
      const footer = renderToStaticMarkup(createElement(Footer))
      expect(footer).toContain(`href="${path}"`)
      expect(footer).toContain(`<a href="/support">${locale === 'ms' ? 'Bantuan' : 'Help'}</a>`)
    })
  }
  it('keeps the shared #sokong homepage links working with a banner that leads to the page, and no second form', () => {
    for (const [locale, home, page] of [['ms', '/', '/sokong'], ['en', '/en', '/en/support-us']] as const) {
      path = home
      const html = renderToStaticMarkup(createElement(Homepage, { locale }))
      const banner = html.slice(html.indexOf('id="sokong"'), html.indexOf('id="faq"'))
      expect(banner).toContain(`href="${page}"`)
      expect(banner).not.toMatch(/type="radio"|duitnow/)
      expect(html.match(/<h1/g)).toHaveLength(1)
    }
  })
  it('is indexable in both languages and listed in the sitemap', () => {
    const sitemap = readFileSync('public/sitemap-pages.xml', 'utf8')
    for (const [locale, page] of [['ms', '/sokong'], ['en', '/en/support-us']] as const) {
      expect(supportPageHead(locale).links).toContainEqual({ rel: 'canonical', href: 'https://jejakmasjid.my' + page })
      expect(supportPageHead(locale).meta).toContainEqual({ name: 'robots', content: 'index, follow, max-image-preview:large' })
      expect(sitemap).toContain(`<loc>https://jejakmasjid.my${page}</loc>`)
    }
  })
  it('preserves the exact approved static QR, including the merchant artwork', () => {
    expect(createHash('sha256').update(readFileSync('public/support/duitnow-41c96cdc.png')).digest('hex')).toBe(
      '41c96cdc03865b4ce047bde55a25cf8dec4753ebc598789166ad88722afbb338',
    )
  })
})
