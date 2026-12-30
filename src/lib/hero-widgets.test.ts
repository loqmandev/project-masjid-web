import { existsSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from '@tanstack/react-router'
import { routeTree } from '@/routeTree.gen'
import { AppPage, appPageHead } from '@/components/AppPage'
import Hero from '@/components/Hero'
import { homepageHead } from '@/components/Homepage'
import { Signature } from '@/components/ui/Logo'
import { DOWNLOAD_ALTERNATES, FEATURES_ALTERNATES, IBADAH_ALTERNATES, htmlLangForPath, t, twinForPath } from './i18n'
import { APP_STORE_URL, PLAY_STORE_URL } from './site'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))

const sitemap = readFileSync('public/sitemap-pages.xml', 'utf8')
const titles = readFileSync('public/revamp/titles.svg', 'utf8')
const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: ['/'] }) })

describe('app landing pages', () => {
  for (const locale of ['ms','en'] as const) {
    it(`opens with an app introduction, live destinations and no example data in the ${locale} hero`, () => {
      const html = renderToStaticMarkup(createElement(Hero, { locale }))
      expect(html.match(/<h1\b/g)).toHaveLength(1)
      expect(html).toContain(t(locale).hero.supporting)
      expect(html).toContain('href="#ciri"')
      expect(html).toContain(`href="${DOWNLOAD_ALTERNATES[locale]}"`)
      expect(html).toContain('/screens/features/map.webp')
      expect(html).toContain('/revamp/wilayah.webp')
      expect(html).not.toMatch(/<canvas|<script|Sim Test|1:12:40|Abdullah Hukum/)
      expect(homepageHead(locale).links.filter(link => link.rel === 'alternate')).toHaveLength(3)
    })

    for (const [page, paths] of Object.entries({ features: FEATURES_ALTERNATES, download: DOWNLOAD_ALTERNATES, ibadah: IBADAH_ALTERNATES })) {
      const key = page as 'features' | 'download' | 'ibadah'
      const path = paths[locale]
      it(`serves ${path} with a language twin, matching artwork and canonical URL`, () => {
        expect(router.matchRoutes(path, {}).at(-1)?.pathname).toBe(path)
        expect(twinForPath(twinForPath(path)!)).toBe(path)
        expect(htmlLangForPath(path)).toBe(locale)
        expect(sitemap).toContain(`<loc>https://jejakmasjid.my${path}</loc>`)
        expect(appPageHead(key,locale).links).toContainEqual({ rel: 'canonical', href: 'https://jejakmasjid.my'+path })
        const html = renderToStaticMarkup(createElement(AppPage,{ page:key, locale }))
        expect(html.match(/<h1\b/g)).toHaveLength(1)
        for (const [,src] of html.matchAll(/<img [^>]*src="(\/[^"]+)"/g)) expect(existsSync('public'+src),src).toBe(true)
        for (const [,id] of html.matchAll(/titles\.svg#([^"]+)/g)) expect(titles).toContain(`id="${id}"`)
        if (key === 'download') {
          expect(html).toContain(APP_STORE_URL)
          expect(html).toContain(PLAY_STORE_URL)
        }
        if (key === 'ibadah') {
          expect(html).toContain(t(locale).highlights.noPayment)
          expect(html).not.toContain('<form')
        }
      })
    }
  }

  it('loads only the footer signature lazily', () => {
    for (const dark of [true, false]) {
      const html = renderToStaticMarkup(createElement(Signature, { dark }))
      expect(html).toContain(dark ? 'loading="lazy"' : 'loading="eager"')
      expect(html).toContain(dark ? '/revamp/logo-light.svg' : '/revamp/logo.svg')
      expect(html).toContain('width="408" height="100"')
    }
  })
})
