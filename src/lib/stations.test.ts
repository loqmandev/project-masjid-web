import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isNotFound, isRedirect } from '@tanstack/react-router'

vi.mock('@tanstack/react-start/server', () => ({ setResponseHeader: vi.fn() }))
vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('./worker-env', () => ({ getWorkerEnv: vi.fn() }))
vi.mock('./jm-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./jm-api')>()),
  getStationPage: vi.fn(),
  getLinePage: vi.fn(),
  getPrayerTimes: vi.fn(),
  getStationSitemap: vi.fn(),
  getSitemapCount: vi.fn(),
}))

import { getLinePage, getPrayerTimes, getSitemapCount, getStationPage, getStationSitemap } from './jm-api'
import { getWorkerEnv } from './worker-env'
import { lineLoader, stationLoader } from './stations-loaders'
import { sitemapIndexResponse, stationSitemapResponse } from './sitemap'
import { lineHead, stationHead } from './station-seo'
import {
  distanceLabel,
  isEstimate,
  lineJsonLd,
  lineTitle,
  stationJsonLd,
  stationLabel,
  stationTitle,
  validateLinePage,
  validateNearestStations,
  validateStationPage,
  walkLabel,
} from './stations'

const KJ = { code: 'KJ', name: 'LRT Kelana Jaya Line', colour: '#E0115F', seq: 12 }
const place = (over: Record<string, unknown> = {}) => ({
  slug: 'masjid-negara',
  name: 'Masjid Negara',
  type: 'masjid',
  districtName: 'Kuala Lumpur',
  stateName: 'Kuala Lumpur',
  lat: 3.1417,
  lng: 101.6918,
  walkM: 420,
  walkMin: 6,
  exitName: 'Pintu A',
  straightM: 350,
  confidence: 'high',
  ...over,
})
const stationBody = (over: Record<string, unknown> = {}) => ({
  station: { slug: 'pasar-seni', name: 'Pasar Seni', lat: 3.1424, lng: 101.6953, lines: [KJ] },
  places: [place(), place({ slug: 'masjid-jamek', name: 'Masjid Jamek', walkM: 900, walkMin: 12, exitName: null, confidence: 'check' })],
  indexable: true,
  attribution: 'Data GTFS: data.gov.my',
  ...over,
})
const lineBody = (stations = 3) => ({
  line: { code: 'KJ', name: 'LRT Kelana Jaya Line', colour: '#E0115F' },
  stations: Array.from({ length: stations }, (_, i) => ({
    slug: `stesen-${i + 1}`,
    name: `Stesen ${i + 1}`,
    lat: 3.1,
    lng: 101.6,
    seq: stations - i,
    lines: [KJ],
    places: [place({ slug: `masjid-${i + 1}`, name: `Masjid ${i + 1}` })],
  })),
  indexable: true,
  attribution: 'Data GTFS: data.gov.my',
})

describe('labels', () => {
  it('walk label carries the exit when named', () => {
    expect(walkLabel({ exitName: 'Pintu A', walkMin: 5 })).toBe('Pintu A · 5 min jalan kaki')
    expect(walkLabel({ exitName: null, walkMin: 12 })).toBe('12 min jalan kaki')
  })
  it('confidence=check is an estimate (anggaran)', () => {
    expect(isEstimate({ confidence: 'check' })).toBe(true)
    expect(isEstimate({ confidence: 'high' })).toBe(false)
  })
  it('distance label', () => {
    expect(distanceLabel(418)).toBe('420 m')
    expect(distanceLabel(1180)).toBe('1.2 km')
  })
  it('station titles say masjid & surau, with the mode', () => {
    expect(stationTitle({ slug: 'pasar-seni', name: 'Pasar Seni', lat: 0, lng: 0, lines: [KJ] })).toBe(
      'Masjid & Surau dekat Stesen LRT Pasar Seni',
    )
    expect(stationLabel({ name: 'Sentul (KTM)', lines: [{ code: 'KB' }] })).toBe('Stesen KTM Sentul')
    expect(stationLabel({ name: 'Bandar Tasik Selatan', lines: [{ code: 'SP' }, { code: 'KB' }, { code: 'ERL' }] })).toBe(
      'Stesen Bandar Tasik Selatan',
    )
    expect(lineTitle({ code: 'KJ', name: 'LRT Kelana Jaya Line', colour: null })).toBe('Masjid & Surau sepanjang laluan LRT Kelana Jaya')
  })
})

describe('validation', () => {
  it('station page: masjids first then suraus, each by walk; drops bad places, keeps attribution', () => {
    const body = stationBody({
      places: [
        place({ walkM: 900, name: 'B' }),
        { name: 'bad' },
        place({ walkM: 50, name: 'Surau S', type: 'mini surau' }),
        place({ walkM: 100, name: 'A' }),
        place({ walkM: 40, name: 'Masjid Tanpa Jenis', type: null }),
      ],
    })
    const p = validateStationPage(body)!
    expect(p.places.map((x) => x.name)).toEqual(['Masjid Tanpa Jenis', 'A', 'B', 'Surau S'])
    expect(p.attribution).toBe('Data GTFS: data.gov.my')
    expect(validateStationPage({ station: { slug: 'X Y' } })).toBeNull()
  })
  it('indexable only with >= 1 masjid and the backend saying so', () => {
    expect(validateStationPage(stationBody())!.indexable).toBe(true)
    expect(validateStationPage(stationBody({ places: [] }))!.indexable).toBe(false)
    expect(validateStationPage(stationBody({ indexable: false }))!.indexable).toBe(false)
  })
  it('line page: stations in seq order; indexable needs 3 stations with a masjid', () => {
    const p = validateLinePage(lineBody(3))!
    expect(p.stations.map((s) => s.seq)).toEqual([1, 2, 3])
    expect(p.indexable).toBe(true)
    expect(validateLinePage(lineBody(2))!.indexable).toBe(false)
  })
  it('nearest stations: absent = null, capped at 3', () => {
    expect(validateNearestStations(undefined)).toBeNull()
    const s = { name: 'Pasar Seni', slug: 'pasar-seni', lines: [KJ], walkM: 420, walkMin: 6, exitName: null, confidence: 'high' }
    expect(validateNearestStations([s, s, s, s])).toHaveLength(3)
    expect(validateNearestStations([{ ...s, slug: '../x' }])).toEqual([])
  })
})

describe('JSON-LD and head', () => {
  it('station: TrainStation + ItemList of masjids', () => {
    const ld = stationJsonLd(validateStationPage(stationBody())!)
    const types = ld['@graph'].map((n) => n['@type'])
    expect(types).toEqual(['TrainStation', 'ItemList'])
    expect(ld['@graph'][1]).toMatchObject({ numberOfItems: 2 })
  })
  it('line: ItemList of stations', () => {
    expect(lineJsonLd(validateLinePage(lineBody(3))!)).toMatchObject({ '@type': 'ItemList', numberOfItems: 3 })
  })
  it('noindex, follow when not indexable; canonical otherwise', () => {
    const robots = (h: { meta: Array<Record<string, string>> }) => h.meta.find((m) => m.name === 'robots')!.content
    expect(robots(stationHead(validateStationPage(stationBody())!))).toMatch(/^index/)
    expect(robots(stationHead(validateStationPage(stationBody({ places: [] }))!))).toBe('noindex, follow')
    expect(robots(lineHead(validateLinePage(lineBody(2))!))).toBe('noindex, follow')
    expect(stationHead(validateStationPage(stationBody())!).links[0].href).toBe('https://jejakmasjid.my/stesen/pasar-seni')
    expect(lineHead(validateLinePage(lineBody(3))!).links[0].href).toBe('https://jejakmasjid.my/laluan/kj')
  })
})

describe('loaders', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true', STATION_PAGES_ENABLED: 'true' })
    vi.mocked(getStationPage).mockResolvedValue({ status: 200, body: stationBody() })
    vi.mocked(getLinePage).mockResolvedValue({ status: 200, body: lineBody(3) })
    vi.mocked(getPrayerTimes).mockResolvedValue({ status: 503, body: null })
  })
  const thrown = async (p: Promise<unknown>) => p.then(() => null, (e: unknown) => e)

  it.each([undefined, 'false', 'TRUE', '1'])('flag %s: station and line 404 before any backend call', async (flag) => {
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true', STATION_PAGES_ENABLED: flag })
    expect(isNotFound(await thrown(stationLoader('pasar-seni')))).toBe(true)
    expect(isNotFound(await thrown(lineLoader('kj')))).toBe(true)
    expect(getStationPage).not.toHaveBeenCalled()
    expect(getLinePage).not.toHaveBeenCalled()
  })
  it('flag on: station page loads; backend 404 is a 404; bad slug never reaches the backend', async () => {
    const d = await stationLoader('pasar-seni')
    expect(d.page.places).toHaveLength(2)
    expect(d.prayers).toBeNull()
    expect(d.wishlist).toBe(false)
    vi.mocked(getStationPage).mockResolvedValue({ status: 404, body: null })
    expect(isNotFound(await thrown(stationLoader('pasar-seni')))).toBe(true)
    vi.mocked(getStationPage).mockClear()
    expect(isNotFound(await thrown(stationLoader('Bad_Slug')))).toBe(true)
    expect(getStationPage).not.toHaveBeenCalled()
  })
  it('invalid backend payload is the resting page, not a 404', async () => {
    vi.mocked(getStationPage).mockResolvedValue({ status: 200, body: { nope: true } })
    const e = await thrown(stationLoader('pasar-seni'))
    expect(e).toBeInstanceOf(Error)
  })
  it('line: upper-case URL redirects to lower case', async () => {
    expect(isRedirect(await thrown(lineLoader('KJ')))).toBe(true)
    const d = await lineLoader('kj')
    expect(getLinePage).toHaveBeenCalledWith('KJ')
    expect(d.page.stations).toHaveLength(3)
  })
  it('wishlist link only with WISHLIST_APP_LINKS=true', async () => {
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true', STATION_PAGES_ENABLED: 'true', WISHLIST_APP_LINKS: 'true' })
    expect((await stationLoader('pasar-seni')).wishlist).toBe(true)
  })
})

describe('sitemap gating', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getSitemapCount).mockResolvedValue({ status: 200, body: { total: 10, pageSize: 5000, masjids: [] } })
    vi.mocked(getStationSitemap).mockResolvedValue({
      status: 200,
      body: { items: [{ slug: 'pasar-seni', updatedAt: '2026-12-08T00:00:00Z' }, { slug: 'BAD', updatedAt: 'x' }], lines: [{ code: 'KJ', updatedAt: '2026-12-08T00:00:00Z' }] },
    })
  })
  it('flag off: no stations sitemap in the index, and /sitemaps/stations is 404', async () => {
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true' })
    expect(await (await sitemapIndexResponse()).text()).not.toContain('/sitemaps/stations')
    expect((await stationSitemapResponse()).status).toBe(404)
    expect(getStationSitemap).not.toHaveBeenCalled()
  })
  it('flag on: index lists it, and it lists lines then valid stations', async () => {
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true', STATION_PAGES_ENABLED: 'true' })
    expect(await (await sitemapIndexResponse()).text()).toContain('https://jejakmasjid.my/sitemaps/stations')
    const r = await stationSitemapResponse()
    expect(r.status).toBe(200)
    const xml = await r.text()
    expect(xml).toContain('<loc>https://jejakmasjid.my/laluan/kj</loc>')
    expect(xml).toContain('<loc>https://jejakmasjid.my/stesen/pasar-seni</loc>')
    expect(xml).not.toContain('BAD')
  })
  it('backend flag off (404) gives a 404 sitemap', async () => {
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true', STATION_PAGES_ENABLED: 'true' })
    vi.mocked(getStationSitemap).mockResolvedValue({ status: 404, body: null })
    expect((await stationSitemapResponse()).status).toBe(404)
  })
})

describe('station page view', () => {
  it('renders masjid rows with exit, anggaran, Jumaat and the attribution; no surau section without suraus', async () => {
    const { createElement } = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { StationPageView } = await import('@/components/StationPages')
    const html = renderToStaticMarkup(
      createElement(StationPageView, { page: validateStationPage(stationBody())!, prayers: null, mapKey: null }),
    )
    expect(html).toContain('Masjid &amp; Surau dekat Stesen LRT Pasar Seni')
    expect(html).toContain('Pintu A · 6 min jalan kaki')
    expect(html.match(/>anggaran</g)).toHaveLength(1)
    expect(html).toContain('Solat Jumaat: Ya')
    expect(html).toContain('Data GTFS: data.gov.my')
    expect(html).toContain('href="/laluan/kj"')
    expect(html).not.toContain('/wishlist/')
    expect(html).not.toContain('Surau berhampiran')
    expect(html).toContain('<em>Masjid</em>')
  })
  it('a Masjid section then a Surau section, each row with its type chip; counts in the intro', async () => {
    const { createElement } = await import('react')
    const { renderToStaticMarkup } = await import('react-dom/server')
    const { StationPageView } = await import('@/components/StationPages')
    const body = stationBody({ places: [place({ slug: 'surau-a', name: 'Surau A', type: 'surau', walkM: 80, walkMin: 1 }), place()] })
    const html = renderToStaticMarkup(createElement(StationPageView, { page: validateStationPage(body)!, prayers: null, mapKey: null }))
    expect(html).toContain('1 masjid dan 1 surau dalam 15 minit berjalan kaki')
    expect(html.indexOf('Masjid berhampiran')).toBeLessThan(html.indexOf('Surau berhampiran'))
    expect(html).toContain('<em class="s">Surau</em><a href="/masjid/surau-a"')
    expect(html).toContain('Solat Jumaat: Tidak')
    const ld = JSON.stringify(stationJsonLd(validateStationPage(body)!))
    expect(ld).toContain('"@type":"Mosque"')
    expect(ld).toContain('"@type":"PlaceOfWorship"')
  })
})

describe('line page island', () => {
  it('renders every station and place as static HTML with the JSON-LD; the route data is head fields + HTML', async () => {
    vi.mocked(getWorkerEnv).mockResolvedValue({ MASJID_PAGES_ENABLED: 'true', STATION_PAGES_ENABLED: 'true', WISHLIST_APP_LINKS: 'true' })
    vi.mocked(getLinePage).mockResolvedValue({ status: 200, body: lineBody(3) })
    const { lineIslandLoader } = await import('./stations-loaders')
    const d = await lineIslandLoader('kj')
    expect(Object.keys(d).sort()).toEqual(['head', 'html'])
    expect(d.head).toMatchObject({ path: '/laluan/kj', indexable: true })
    expect(d.html).toMatch(/^<main lang="ms">/)
    expect(d.html).toContain('<ol class="sx-st" style="--lc:')
    expect(d.html).toContain('href="/wishlist/laluan/kj"')
    expect(d.html).toMatch(/<li class="sx-r"><p><em>Masjid<\/em><a href="\/masjid\//)
    expect(d.html).toMatch(/<script type="application\/ld\+json">\{"@context":"https:\/\/schema.org","@type":"ItemList"/)
    expect(d.html).not.toContain('<!-- -->')
  })
  it('stash hands the HTML to the render by id', async () => {
    const { islandFromStash, stashIsland } = await import('./island')
    const id = stashIsland('<p>x</p>')
    expect(islandFromStash(id)).toBe('<p>x</p>')
    expect(islandFromStash('nope')).toBeNull()
    expect(islandFromStash(null)).toBeNull()
  })
})
