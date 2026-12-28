import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import Homepage from '@/components/Homepage'
import Footer from '@/components/Footer'

let path = '/'
vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@tanstack/react-router', async original => ({
  ...await original<typeof import('@tanstack/react-router')>(),
  useLocation: ({ select }: { select: (l: { pathname: string }) => unknown }) => select({ pathname: path }),
}))

describe('development support on the homepage', () => {
  for (const locale of ['ms', 'en'] as const) {
    it(`${locale}: local QR, exact preset choices, terms upfront, help still distinct`, () => {
      path = locale === 'ms' ? '/' : '/en'
      const html = renderToStaticMarkup(createElement(Homepage, { locale }))
      const section = html.slice(html.indexOf('id="sokong"'), html.indexOf('id="faq"'))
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
      expect(footer).toContain(`href="${path}#sokong"`)
      expect(footer).toContain('href="/support"')
    })
  }
  it('preserves the exact approved static QR, including the merchant artwork', () => {
    expect(createHash('sha256').update(readFileSync('public/support/duitnow-41c96cdc.png')).digest('hex')).toBe(
      '41c96cdc03865b4ce047bde55a25cf8dec4753ebc598789166ad88722afbb338',
    )
  })
})
