// @vitest-environment jsdom
import { readFileSync, existsSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import CollaborationContact from '@/components/CollaborationContact'
import Homepage from '@/components/Homepage'
import { SITE, WHATSAPP_URL } from './site'
import { t } from './i18n'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
afterEach(() => { cleanup(); vi.restoreAllMocks() })

for (const locale of ['ms', 'en'] as const) it(`offers selectable email, copy, localized mailto and WhatsApp in ${locale}`, async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText }) })
  const { container } = render(createElement(CollaborationContact, { locale }))
  expect(screen.getByText(SITE.email)).toBeTruthy()
  expect(screen.getByRole('link', { name: t(locale).collaboration.contact }).getAttribute('href')).toBe(`mailto:${SITE.email}?subject=${encodeURIComponent(t(locale).collaboration.subject)}`)
  expect(screen.getByRole('link', { name: t(locale).collaboration.whatsapp }).getAttribute('href')).toBe(WHATSAPP_URL)
  fireEvent.click(screen.getByRole('button', { name: t(locale).collaboration.copy }))
  await screen.findByText(t(locale).collaboration.copied)
  expect(writeText).toHaveBeenCalledWith(SITE.email)
  expect(container.querySelector('form')).toBeNull()
})

it.each(['denied', 'unavailable'])('selects the email when clipboard is %s', async mode => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => mode === 'denied' ? { writeText: vi.fn().mockRejectedValue(new Error('denied')) } : undefined })
  render(createElement(CollaborationContact, { locale: 'ms' }))
  fireEvent.click(screen.getByRole('button', { name: 'Salin e-mel' }))
  await screen.findByText(t('ms').collaboration.select)
  expect(window.getSelection()?.toString()).toBe(SITE.email)
})

it('places the app gallery before stats and collaboration after reviews/media before the ecosystem', () => {
  const stats = JSON.parse(readFileSync('src/lib/fixtures/public-stats.json', 'utf8'))
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(createElement(Homepage, { locale: 'en', stats }))
  const ids = [...container.querySelectorAll('main > section')].map(section => section.id)
  expect(ids).toContain('angka')
  expect(ids).toContain('ciri')
  expect(ids.indexOf('ciri')).toBeLessThan(ids.indexOf('angka'))
  const band = container.querySelector('#kolaborasi')!
  expect(container.querySelector('#ulasan')!.compareDocumentPosition(band) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(band.nextElementSibling?.textContent).toContain(t('en').ecosystem.title)
  expect(band.querySelectorAll('article')).toHaveLength(3)
  expect(band.querySelector('.collaboration-contact')).toBeTruthy()
  expect(container.querySelector('a[href="/ajk"]')).toBeNull()
})

it('removes the AJK page and interest endpoint from the route tree and sitemap', () => {
  for (const name of ['ajk.tsx', 'api.ajk-interest.ts']) expect(existsSync(`src/routes/${name}`)).toBe(false)
  const tree = readFileSync('src/routeTree.gen.ts', 'utf8')
  expect(tree).not.toMatch(/['"]\/ajk['"]|\/api\/ajk-interest/)
  expect(readFileSync('public/sitemap-pages.xml', 'utf8')).not.toContain('/ajk')
})

for (const locale of ['ms', 'en'] as const) it(`renders the What we build section in ${locale}`, () => {
  const stats = JSON.parse(readFileSync('src/lib/fixtures/public-stats.json', 'utf8'))
  const container = document.createElement('div')
  container.innerHTML = renderToStaticMarkup(createElement(Homepage, { locale, stats }))
  const eco = t(locale).ecosystem
  const section = container.querySelector('#kolaborasi')!.nextElementSibling!
  expect(section.querySelector('h2')?.textContent).toBe(eco.title)
  expect(section.textContent).toContain(eco.intro)
  expect([...section.querySelectorAll('h3')].map(h => h.textContent)).toEqual(eco.cards.map(c => c.name))
  expect([...section.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['/download', locale === 'ms' ? '/rakan' : '/en/partners', 'https://shop.jejakmasjid.my'])
  for (const card of eco.cards) expect(section.textContent).toContain(card.text)
  expect(section.textContent).not.toContain('merchant.jejakmasjid.my')
})
