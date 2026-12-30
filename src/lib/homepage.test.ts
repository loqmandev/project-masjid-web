import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
import Homepage from '@/components/Homepage'
import { FEATURES_ALTERNATES, t } from './i18n'

describe('SSR homepage content', () => {
  for (const locale of ['ms', 'en'] as const) it(`renders the approved ${locale} feature tour before hydration`, () => {
    const html = renderToStaticMarkup(createElement(Homepage, { locale }))
    const copy = t(locale)
    expect(html.match(/<h1\b/g)).toHaveLength(1)
    expect(html).toContain(copy.hero.supporting)
    expect(html).toContain(`href="${FEATURES_ALTERNATES[locale]}"`)
    expect(html).toContain('"@type":"FAQPage"')
    expect(html).toContain(copy.faq.items[0].q)
    for (const id of ['ciri', 'ulasan', 'sokong', 'faq']) expect(html).toContain(`id="${id}"`)
    expect(html).not.toMatch(/<canvas|\/screens\/0\d-|id="committees"|id="features"/)
    for (const id of ['nearby','saved','profile','sharing','review','train']) {
      expect(html).toContain(`/screens/features/${id}.webp`)
    }
    expect(html.indexOf('id="ciri"')).toBeLessThan(html.indexOf('id="ulasan"'))
    expect(html.indexOf('id="ulasan"')).toBeLessThan(html.indexOf('id="faq"'))
    expect(html).toContain(copy.highlights.sample)
  })
})
