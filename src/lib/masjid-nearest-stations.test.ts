import { beforeEach, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { page } from './masjid-fixture'

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (fn: unknown) => fn }) }),
}))
vi.mock('@tanstack/react-start/server', () => ({ setResponseHeader: vi.fn() }))
let stationVar: string | undefined
vi.mock('./worker-env', () => ({ getWorkerEnv: async () => ({ STATION_PAGES_ENABLED: stationVar }) }))
vi.mock('./jm-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./jm-api')>()),
  getMasjidPage: vi.fn(),
  getFacilityCatalogue: vi.fn(),
  getPrayerTimes: vi.fn(),
}))
import { getMasjidPage, getPrayerTimes } from './jm-api'
import { loadMasjid } from './masjid-server'
import { NearestStationsBlock } from '@/components/StationPages'

const nearest = [
  { name: 'Pasar Seni', slug: 'pasar-seni', lines: [{ code: 'KJ', name: 'LRT Kelana Jaya Line', colour: '#E0115F' }], walkM: 420, walkMin: 6, exitName: 'Pintu A', confidence: 'high' },
  { name: 'Muzium Negara', slug: 'muzium-negara', lines: [{ code: 'KG', name: 'MRT Kajang Line', colour: null }], walkM: 950, walkMin: 13, exitName: null, confidence: 'check' },
]

beforeEach(() => {
  vi.clearAllMocks()
  stationVar = 'true'
  vi.mocked(getMasjidPage).mockResolvedValue({ status: 200, body: { ...page, nearestStations: nearest } })
  vi.mocked(getPrayerTimes).mockResolvedValue({ status: 503, body: null })
})

const load = () => (loadMasjid as unknown as (a: { data: { slug: string } }) => Promise<any>)({ data: { slug: page.masjid.slug } })

it('flag on + key present: validated stations travel beside the page, never inside it', async () => {
  const d = await load()
  expect(d.nearestStations).toHaveLength(2)
  expect('nearestStations' in d.page).toBe(false)
})
it('web flag off: no block even when the backend sends stations', async () => {
  stationVar = undefined
  expect((await load()).nearestStations).toBeNull()
})
it('backend key absent (transit flag off): no block', async () => {
  vi.mocked(getMasjidPage).mockResolvedValue({ status: 200, body: page })
  expect((await load()).nearestStations).toBeNull()
})
it('block links each station page with walk, exit and the anggaran label', () => {
  const html = renderToStaticMarkup(createElement(NearestStationsBlock, { stations: nearest as never }))
  expect(html).toContain('Stesen terdekat')
  expect(html).toContain('href="/stesen/pasar-seni"')
  expect(html).toContain('Stesen LRT Pasar Seni')
  expect(html).toContain('Stesen LRT Pasar Seni</a><span class="text-sm text-muted-foreground">, 6 minit (Pintu A)</span>')
  expect(html.match(/anggaran/g)).toHaveLength(1)
  expect(renderToStaticMarkup(createElement(NearestStationsBlock, { stations: [] }))).toBe('')
})
