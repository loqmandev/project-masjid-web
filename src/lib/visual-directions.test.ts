// @vitest-environment jsdom
// JM-075 template behaviour: server HTML, picker, gallery, loader, head. Uses the PREVIEW view (the
// real MyTOWN record, holds open) and the RELEASE view (synthetic test-only cleared record).
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (fn: unknown) => fn }) }),
}))
let requestUrl = 'https://jejakmasjid.my/'
vi.mock('@tanstack/react-start/server', () => ({ setResponseHeader: vi.fn(), getRequestUrl: () => new URL(requestUrl) }))
let allowlist: string | undefined
vi.mock('./worker-env', () => ({
  getWorkerEnv: async () => ({ MASJID_AJK_ENABLED: 'false', VISUAL_DIRECTIONS_VENUES: allowlist }),
}))
vi.mock('./jm-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./jm-api')>()),
  getMasjidPage: vi.fn(),
  getFacilityCatalogue: vi.fn(),
  getPrayerTimes: vi.fn(),
}))

import { MasjidPage } from '@/components/MasjidPages'
import { FloorPicker, GuideGallery } from '@/components/masjid/VisualDirections'
import { getFacilityCatalogue, getMasjidPage, getPrayerTimes } from './jm-api'
import { loadMasjid } from './masjid-server'
import { masjidSeo } from './masjid-seo'
import { mosqueJsonLd } from './jsonld'
import { facilityCatalogue } from './masjid-fixture'
import { SITE } from './site'
import { reportHref, withoutRawPhotos, type GuideView } from './visual-directions'
import { MYTOWN_RECORD, guideViewFor } from './visual-directions.server'
import { PREVIEW, RAW, RELEASE, SLUG, clearedRecord, mytown, pageCatalogue } from './visual-directions-fixture'

const prayers = {
  subuh: '2026-12-22T06:01:00+08:00', zohor: '2026-12-22T13:14:00+08:00', asar: '2026-12-22T16:37:00+08:00',
  maghrib: '2026-12-22T19:12:00+08:00', isyak: '2026-12-22T20:26:00+08:00', timeZone: 'Asia/Kuala_Lumpur',
}
type Props = Partial<Parameters<typeof MasjidPage>[0]>
const markup = (props: Props = {}) =>
  renderToStaticMarkup(
    createElement(MasjidPage, {
      page: withoutRawPhotos(mytown), prayers: null, ajk: false, mapKey: null, reviews: null,
      facilityCatalogue: pageCatalogue, guide: PREVIEW, ...props,
    }),
  )
const dom = (html: string) => {
  const doc = document.implementation.createHTMLDocument()
  doc.body.innerHTML = html
  return doc
}
// Text with a space at every element boundary, whitespace collapsed.
const text = (el: Element | null | undefined) =>
  el?.innerHTML.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1').trim()
const meta = (s: ReturnType<typeof masjidSeo>, key: string) =>
  s.meta.find((m) => m.name === key || m.property === key)?.content

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  requestUrl = 'https://jejakmasjid.my/'
})

describe('guide view data (INV-1/2, REQ-06/16/21)', () => {
  it('routes: all 8 verified on site, recorded 22 Dec 2026, no guessed visit date', () => {
    expect(PREVIEW.routes).toHaveLength(8)
    expect(PREVIEW.confirmation).toBe('Lift and escalator routes confirmed on site · recorded 22 Dec 2026 · visit date not recorded · no dated route photos yet')
    for (const r of MYTOWN_RECORD.routes) {
      expect(r.source.type).toMatch(/^onsite_/)
      expect(r.source.visitedAt).toBeNull()
    }
  })
  it('an unverified mode is dropped from the view', () => {
    const v = guideViewFor(SLUG, SLUG, true, {
      [SLUG]: {
        ...MYTOWN_RECORD,
        routes: MYTOWN_RECORD.routes.map((r) => (r.from === 'L3' && r.mode === 'escalator' ? { ...r, status: 'unverified' as const } : r)),
      },
    })!
    expect(v.routes).toHaveLength(7)
    const row = text(dom(markup({ guide: v })).querySelector('#vd-from-l3'))
    expect(row).toBe('From L3 Lift · Behind Mee Tarik Warisan Asli Go up to Level 5 in the Blue Zone. Follow the Blue Zone signs to Level 5.')
  })
  it('Malay description fits 155 characters and names Blue Zone once, no venue name', () => {
    expect(PREVIEW.description.length).toBeLessThanOrEqual(155)
    expect(PREVIEW.description).toMatch(/^Lokasi: Level 5, Blue Zone,/)
    expect(PREVIEW.description.match(/Blue Zone/g)).toHaveLength(1)
    expect(PREVIEW.description).not.toMatch(/MyTOWN/)
  })
  it('the correction mail names venue, room and floor, never location data', () => {
    const href = decodeURIComponent(reportHref(PREVIEW, 'L2'))
    expect(href).toMatch(/^mailto:admin@jejakmasjid\.my\?subject=Directions correction: Surau MyTOWN/)
    expect(href).toContain('Starting floor: L2')
    expect(href).toContain(`/masjid/${SLUG}`)
    expect(href).not.toMatch(/3\.13|101\.72|lat|lng|coord/i)
    expect(decodeURIComponent(reportHref(PREVIEW, 'unsure'))).toContain('Starting floor: Not sure')
    expect(decodeURIComponent(reportHref(PREVIEW, null))).toContain('Starting floor: not chosen')
  })
})

describe('loader (INV-3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getMasjidPage).mockResolvedValue({ status: 200, body: mytown })
    vi.mocked(getFacilityCatalogue).mockResolvedValue({ status: 200, body: facilityCatalogue })
    vi.mocked(getPrayerTimes).mockResolvedValue({ status: 503, body: null })
  })
  it('allowlisted local preview: preview view and no raw photo URL anywhere in the loader data', async () => {
    allowlist = SLUG
    vi.stubEnv('VITE_JM075_LOCAL_PREVIEW', '1')
    requestUrl = `http://127.0.0.1:8792/masjid/${SLUG}`
    const r = (await loadMasjid({ data: { slug: SLUG } })) as Awaited<ReturnType<typeof loadMasjid>>
    expect(r.guide?.mode).toBe('preview')
    expect(r.page.photos).toEqual([])
    expect(r.page.rooms?.[0].photos).toEqual([])
    expect(r.page.facilities?.[0].photos).toEqual([])
    expect(JSON.stringify(r)).not.toMatch(/imagedelivery|data:image/)
    // Server-only fields never reach the loader data (hydration); only the preview banner's hold text.
    expect(JSON.stringify({ ...r.guide, holds: [] })).not.toMatch(/approval|permission|photoEvidence|siteChecks|"file"|recordedAt/)
    expect(r.guide?.holds.length).toBeGreaterThan(10)
    expect(r.page.facilities?.[0].state).toBe('confirmed')
  })
  it('not allowlisted: guide null and the page payload untouched', async () => {
    allowlist = undefined
    const r = (await loadMasjid({ data: { slug: SLUG } })) as Awaited<ReturnType<typeof loadMasjid>>
    expect(r.guide).toBeNull()
    expect(r.page.photos.map((p) => p.url)).toEqual([RAW('person-hero'), RAW('congregation')])
    expect(r.page.facilities?.[0].photos).toHaveLength(1)
  })
})

describe('server HTML (REQ-01 to REQ-17, REQ-29/30/34/34b)', () => {
  const html = markup()
  const doc = dom(html)
  it('H1, direct answer, every verified route, fallback and arrival landmark', () => {
    expect(text(doc.querySelector('h1'))).toBe('Surau MyTOWN Shopping Centre')
    expect(text(doc.querySelector('.vd-answer'))).toBe('Level 5 · Blue Zone')
    for (const r of PREVIEW.routes) expect(html).toContain(r.landmark)
    expect(text(doc.querySelector('#vd-from-l3'))).toBe(
      'From L3 Lift · Behind Mee Tarik Warisan Asli Escalator · In front of Baby Cami Sushi Take either one in the Blue Zone up to Level 5.',
    )
    expect(text(doc.querySelector('#vd-from-unsure'))).toContain('Follow the Blue Zone signs to the lift')
    expect(text(doc.querySelector('.vd-arrival'))).toContain('The surau door is on the right of the wall.')
    expect(doc.querySelectorAll('.vd-route[hidden]')).toHaveLength(0)
  })
  it('the floor picker is a labelled group of jump links before hydration', () => {
    const group = doc.querySelector('[role="group"][aria-label="Starting floor"]')
    expect([...group!.querySelectorAll('a')].map((a) => [text(a), a.getAttribute('href')])).toEqual([
      ['G', '#vd-from-g'], ['L1', '#vd-from-l1'], ['L2', '#vd-from-l2'], ['L3', '#vd-from-l3'], ['Not sure', '#vd-from-unsure'],
    ])
  })
  it('seven captioned images, entrance first and eager, the rest lazy, all sized', () => {
    for (const [view, held] of [[PREVIEW, true], [RELEASE, false]] as [GuideView, boolean][]) {
      const d = dom(markup({ guide: view }))
      const imgs = [...d.querySelectorAll('.vd-strip img')]
      expect(imgs).toHaveLength(7)
      expect(imgs.map((i) => i.getAttribute('src'))).toEqual((held ? MYTOWN_RECORD : clearedRecord).photos.map((p) => `/visual-directions/mytown/${p.file}`))
      expect(imgs[1].getAttribute('src')).toBe('/visual-directions/mytown/02-entrance-door.webp')
      expect(imgs[0].getAttribute('loading')).toBe('eager')
      expect(imgs[0].getAttribute('fetchpriority')).toBe('high')
      for (const img of imgs.slice(1)) expect(img.getAttribute('loading')).toBe('lazy')
      for (const img of imgs) {
        expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
        expect(Number(img.getAttribute('height'))).toBeGreaterThan(0)
        expect(img.getAttribute('alt')!.length).toBeGreaterThan(20)
      }
      const first = text(d.querySelector('.vd-shot figcaption'))
      expect(first).toMatch(/^1 \/ 7 Entrance · The blue SURAU wall on Level 5, Blue Zone, with the door on the right/)
      expect(first?.includes('Preview only')).toBe(held)
      expect(d.body.innerHTML).not.toMatch(/imagedelivery|data:image/)
      expect(d.querySelector('.m-gallery')).toBeNull()
      expect(d.querySelector('[aria-label="Where to find it"]')).toBeNull()
    }
  })
  it('prayer times when the server has them; otherwise only the e-Solat link', () => {
    const fallback = text(dom(markup({ prayers: null })).querySelector('[aria-labelledby="vd-prayer-title"]'))
    expect(fallback).toBe(
      'Prayer times today Today’s times are not available here right now. Check JAKIM e-Solat ↗ · Zone WLY01 (Kuala Lumpur, Putrajaya)',
    )
    const withTimes = dom(markup({ prayers }))
    expect(withTimes.querySelector('[aria-labelledby="vd-prayer-title"]')).toBeNull()
    expect(withTimes.querySelector('.m-pt')).not.toBeNull()
  })
  it('keeps Directions, Waze, Open in app and the correction link', () => {
    expect(html).toContain('https://www.google.com/maps/search/?api=1&amp;query=3.134801,101.722509')
    expect(html).toContain('waze.com')
    expect(html).toContain('jejakmasjidmobile://masjid/surau-mall-046')
    expect(text(doc.querySelector('.vd-card a.vd-link'))).toBe('Report incorrect directions')
    expect(html).not.toMatch(/quiz|timer|geolocation|sign in/i)
  })
  it('preview shows the banner with the holds; release has no banner and no held markers', () => {
    expect(text(doc.querySelector('.vd-preview'))).toMatch(/^Local QA preview · not approved for release\. \d+ release holds open\./)
    const rel = dom(markup({ guide: RELEASE }))
    expect(rel.querySelector('.vd-preview')).toBeNull()
    expect(rel.body.innerHTML).not.toMatch(/Preview only|release hold/)
  })
})

describe('head (REQ-31/35, INV-5)', () => {
  const page = withoutRawPhotos(mytown)
  it('title unchanged, guide description, self canonical in both modes', () => {
    const before = masjidSeo(mytown)
    for (const v of [PREVIEW, RELEASE]) {
      const s = masjidSeo(page, false, v)
      expect(s.meta[0]).toEqual(before.meta[0])
      expect(s.meta[0]).toEqual({ title: 'Surau MyTOWN Shopping Centre · Level 5 · Kuala Lumpur | Jejak Masjid' })
      expect(meta(s, 'description')).toBe(v.description)
      expect(s.links[0]).toEqual({ rel: 'canonical', href: `https://jejakmasjid.my/masjid/${SLUG}` })
    }
  })
  it('preview: noindex and the 1200x630 site share image with its own alt', () => {
    const s = masjidSeo(page, false, PREVIEW)
    expect(meta(s, 'robots')).toBe('noindex, nofollow')
    expect(meta(s, 'og:image')).toBe(`${SITE.url}${SITE.ogImage}`)
    expect(meta(s, 'og:image:width')).toBe('1200')
    expect(meta(s, 'og:image:alt')).toBe(`${SITE.name}: ${SITE.tagline}`)
  })
  it('release: indexable, approved entrance share image with its real size and accurate alt', () => {
    const s = masjidSeo(page, false, RELEASE)
    expect(meta(s, 'robots')).toBe('index, follow, max-image-preview:large')
    expect(meta(s, 'og:image')).toBe('https://jejakmasjid.my/visual-directions/mytown/01-entrance-sign.webp')
    expect(meta(s, 'og:image:width')).toBe('387')
    expect(meta(s, 'og:image:height')).toBe('516')
    expect(meta(s, 'og:image:alt')).toBe('Blue wall reading SURAU, Level 5, Blue Zone, with the surau door on the right')
  })
  it('JSON-LD carries no image in either mode (no room or route photos, spec §6)', () => {
    const ld = mosqueJsonLd(page, false, pageCatalogue)
    expect(ld).not.toHaveProperty('image')
    expect(JSON.stringify(ld)).not.toMatch(/imagedelivery|visual-directions/)
  })
  it('the synthetic cleared record is test-only: the real registry still has holds', () => {
    expect(guideViewFor(SLUG, SLUG, false)).toBeNull()
    expect(clearedRecord).not.toBe(MYTOWN_RECORD)
  })
})

describe('after hydration (REQ-04/05/08/09)', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
    Element.prototype.scrollTo = vi.fn()
  })
  it('choosing a floor shows only that route and announces it; Not sure shows the fallback', () => {
    render(createElement(FloorPicker, { guide: PREVIEW }))
    const l2 = screen.getByRole('button', { name: 'L2' })
    expect(l2.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(l2)
    expect(l2.getAttribute('aria-pressed')).toBe('true')
    expect([...document.querySelectorAll('.vd-route:not([hidden])')].map((e) => e.id)).toEqual(['vd-from-l2'])
    expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('Showing directions from L2.')
    expect(decodeURIComponent(screen.getByText('Report incorrect directions').getAttribute('href')!)).toContain('Starting floor: L2')
    fireEvent.click(screen.getByRole('button', { name: 'Not sure' }))
    expect([...document.querySelectorAll('.vd-route:not([hidden])')].map((e) => e.id)).toEqual(['vd-from-unsure'])
  })
  it('prev/next, arrow keys, named dialog, zoom, focus return; counter over seven', () => {
    render(createElement(GuideGallery, { photos: RELEASE.photos }))
    expect(document.querySelector('.vd-counter')?.textContent).toBe('1 / 7')
    const prev = screen.getAllByRole('button', { name: 'Previous photo' })[0]
    const next = screen.getAllByRole('button', { name: 'Next photo' })[0]
    expect(prev).toHaveProperty('disabled', true)
    fireEvent.click(next)
    expect(document.querySelector('.vd-counter')?.textContent).toBe('2 / 7')
    fireEvent.keyDown(document.querySelector('.vd-strip')!, { key: 'ArrowRight' })
    const enlarge = screen.getByRole('button', { name: 'Enlarge photo 3' })
    enlarge.focus()
    act(() => fireEvent.click(enlarge))
    const dialog = document.querySelector('dialog')!
    expect(dialog.hasAttribute('open')).toBe(true)
    expect(text(dialog.querySelector('#vd-viewer-title'))).toBe('Photo 3 of 7')
    fireEvent.keyDown(dialog, { key: 'ArrowLeft' })
    expect(text(dialog.querySelector('#vd-viewer-title'))).toBe('Photo 2 of 7')
    expect(dialog.querySelector('img')?.getAttribute('src')).toBe('/visual-directions/mytown/02-entrance-door.webp')
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(dialog.querySelector('.vd-viewer-frame')?.getAttribute('data-zoom')).toBe('on')
    enlarge.blur()
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Close' })))
    expect(dialog.hasAttribute('open')).toBe(false)
    expect(document.activeElement?.textContent).toMatch(/Enlarge photo/)
  })
})
