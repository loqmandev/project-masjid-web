import { absoluteUrl } from './site'
import { holdsJumaat } from './masjid-seo'

/**
 * Station and line pages (JM-005, masjid-transit SPEC §2 and §3). Pure helpers: payload validation, labels,
 * JSON-LD and sitemap XML. The backend (`/api/public/stations/:slug`, `/api/public/lines/:code`,
 * `/api/public/station-sitemap`) lists masjid, surau and mini surau (owner, 9 Dec 2026, backend JM-012), masjids first;
 * pages show a Masjid section then a Surau section ("mini surau" shows as Surau). Gate: web var STATION_PAGES_ENABLED,
 * exactly "true" = on (JM-006 reads the same var).
 */

export const STATION_SLUG = /^(?!-)(?!.*--)(?!.*-$)[a-z0-9-]{2,100}$/
export const LINE_CODE = /^[A-Za-z]{2,5}$/
export const validStationSlug = (s: string) => STATION_SLUG.test(s)
/** Line codes are case-insensitive at the backend; URLs use lower case (`/laluan/kj`). */
export const normalizeLineCode = (raw: string): string | null => (LINE_CODE.test(raw) ? raw.toUpperCase() : null)
export const linePath = (code: string) => `/laluan/${code.toLowerCase()}`
export const stationPath = (slug: string) => `/stesen/${slug}`

export const stationPagesEnabled = (env: { STATION_PAGES_ENABLED?: unknown }) => env.STATION_PAGES_ENABLED === 'true'

export const DEFAULT_ATTRIBUTION = 'Data GTFS: data.gov.my'

export type LineRef = { code: string; name: string; colour: string | null }
export type Confidence = 'high' | 'check'
export type StationPlace = {
  slug: string | null
  name: string
  type: string | null
  districtName: string | null
  stateName: string | null
  lat: number
  lng: number
  walkM: number
  walkMin: number
  exitName: string | null
  straightM: number
  confidence: Confidence
}
export type Station = { slug: string; name: string; lat: number; lng: number; lines: Array<LineRef & { seq: number }> }
export type StationPage = { station: Station; places: StationPlace[]; indexable: boolean; attribution: string }
export type LinePage = {
  line: LineRef
  stations: Array<Station & { seq: number; places: StationPlace[] }>
  indexable: boolean
  attribution: string
}
export type NearestStation = {
  name: string
  slug: string
  lines: LineRef[]
  walkM: number
  walkMin: number
  exitName: string | null
  confidence: Confidence
}

// ---------------------------------------------------------------------------------------------------------------------
// Validation. Invalid list entries are dropped; an invalid envelope is null (the page shows "resting").
// ---------------------------------------------------------------------------------------------------------------------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null)
const optStr = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.length <= max ? v.trim() || null : null)
const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null
const COLOUR = /^#[0-9A-Fa-f]{6}$/
const PLACE_SLUG = /^(?!-)(?!.*--)(?!.*-$)[a-z0-9-]{3,100}$/

function lineRef(v: unknown): LineRef | null {
  if (!isObj(v)) return null
  const code = typeof v.code === 'string' ? normalizeLineCode(v.code) : null
  const name = str(v.name, 100)
  if (!code || !name) return null
  return { code, name, colour: typeof v.colour === 'string' && COLOUR.test(v.colour) ? v.colour : null }
}
function lineRefs(v: unknown): LineRef[] {
  return (Array.isArray(v) ? v : []).slice(0, 12).map(lineRef).filter((l): l is LineRef => l !== null)
}
function seqLines(v: unknown): Array<LineRef & { seq: number }> {
  return (Array.isArray(v) ? v : [])
    .slice(0, 12)
    .map((l) => {
      const ref = lineRef(l)
      const seq = isObj(l) ? num(l.seq, 0, 1000) : null
      return ref && seq !== null ? { ...ref, seq } : null
    })
    .filter((l): l is LineRef & { seq: number } => l !== null)
}
const confidence = (v: unknown): Confidence => (v === 'high' ? 'high' : 'check')

export function validatePlace(v: unknown): StationPlace | null {
  if (!isObj(v)) return null
  const name = str(v.name)
  const lat = num(v.lat, -90, 90)
  const lng = num(v.lng, -180, 180)
  const walkM = num(v.walkM, 0, 5000)
  const walkMin = num(v.walkMin, 0, 60)
  if (!name || lat === null || lng === null || walkM === null || walkMin === null) return null
  return {
    slug: typeof v.slug === 'string' && PLACE_SLUG.test(v.slug) ? v.slug : null,
    name,
    type: optStr(v.type, 40),
    districtName: optStr(v.districtName),
    stateName: optStr(v.stateName),
    lat,
    lng,
    walkM: Math.round(walkM),
    walkMin: Math.max(1, Math.round(walkMin)),
    exitName: optStr(v.exitName, 80),
    straightM: Math.round(num(v.straightM, 0, 5000) ?? walkM),
    confidence: confidence(v.confidence),
  }
}
/** "masjid" for a masjid (or no type), "surau" for surau / mini surau. */
export const placeKind = (p: Pick<StationPlace, 'type'>): 'masjid' | 'surau' =>
  p.type == null || p.type === 'masjid' ? 'masjid' : 'surau'
const kindRank = (p: Pick<StationPlace, 'type'>) => (placeKind(p) === 'masjid' ? 0 : 1)
/** Masjids first, then suraus; each by walk, then name (same order as the backend). */
const places = (v: unknown, max: number) =>
  (Array.isArray(v) ? v : [])
    .slice(0, max)
    .map(validatePlace)
    .filter((p): p is StationPlace => p !== null)
    .sort((a, b) => kindRank(a) - kindRank(b) || a.walkM - b.walkM || a.name.localeCompare(b.name))

function station(v: unknown): Station | null {
  if (!isObj(v)) return null
  const slug = typeof v.slug === 'string' && STATION_SLUG.test(v.slug) ? v.slug : null
  const name = str(v.name, 100)
  const lat = num(v.lat, -90, 90)
  const lng = num(v.lng, -180, 180)
  if (!slug || !name || lat === null || lng === null) return null
  return { slug, name, lat, lng, lines: seqLines(v.lines) }
}
const attribution = (v: unknown) => str(v, 120) ?? DEFAULT_ATTRIBUTION

export function validateStationPage(body: unknown): StationPage | null {
  if (!isObj(body)) return null
  const st = station(body.station)
  if (!st) return null
  const list = places(body.places, 100)
  // Index only with at least one masjid or surau in walking distance, whatever the payload says.
  return { station: st, places: list, indexable: body.indexable === true && list.length > 0, attribution: attribution(body.attribution) }
}

export function validateLinePage(body: unknown): LinePage | null {
  if (!isObj(body) || !Array.isArray(body.stations)) return null
  const line = lineRef(body.line)
  if (!line) return null
  const stations = body.stations
    .slice(0, 200)
    .map((s) => {
      const st = station(s)
      const seq = isObj(s) ? num(s.seq, 0, 1000) : null
      return st && seq !== null ? { ...st, seq, places: places((s as Record<string, unknown>).places, 20) } : null
    })
    .filter((s): s is LinePage['stations'][number] => s !== null)
    .sort((a, b) => a.seq - b.seq)
  if (!stations.length) return null
  const withPlaces = stations.filter((s) => s.places.length > 0).length
  return { line, stations, indexable: body.indexable === true && withPlaces >= 3, attribution: attribution(body.attribution) }
}

/** `nearestStations` on the masjid by-slug payload. Absent (flag off / older backend) = null = no block. */
export function validateNearestStations(v: unknown): NearestStation[] | null {
  if (!Array.isArray(v)) return null
  return v
    .slice(0, 3)
    .map((s): NearestStation | null => {
      if (!isObj(s)) return null
      const slug = typeof s.slug === 'string' && STATION_SLUG.test(s.slug) ? s.slug : null
      const name = str(s.name, 100)
      const walkM = num(s.walkM, 0, 5000)
      const walkMin = num(s.walkMin, 0, 60)
      if (!slug || !name || walkM === null || walkMin === null) return null
      return {
        slug,
        name,
        lines: lineRefs(s.lines),
        walkM: Math.round(walkM),
        walkMin: Math.max(1, Math.round(walkMin)),
        exitName: optStr(s.exitName, 80),
        confidence: confidence(s.confidence),
      }
    })
    .filter((s): s is NearestStation => s !== null)
}

// ---------------------------------------------------------------------------------------------------------------------
// Labels (Malay)
// ---------------------------------------------------------------------------------------------------------------------

const MODE_BY_LINE: Record<string, string> = {
  KJ: 'LRT', AG: 'LRT', SP: 'LRT', SA: 'LRT',
  KG: 'MRT', PY: 'MRT',
  MR: 'Monorel',
  BRT: 'BRT',
  ERL: 'ERL',
  KB: 'KTM', KD: 'KTM',
}

/** "LRT", "LRT/MRT"; empty when the station has no known line or more than two modes (KL Sentral). */
export function stationModes(lines: Array<Pick<LineRef, 'code'>>): string {
  const modes = [...new Set(lines.map((l) => MODE_BY_LINE[l.code]).filter((m): m is string => !!m))]
  return modes.length && modes.length <= 2 ? modes.join('/') : ''
}

/** "Sentul (KTM)" → "Sentul" when the mode is already in front of the name. */
export function stationDisplayName(name: string, modes: string) {
  if (!modes) return name
  return name.replace(/\s*\(([A-Za-z/]+)\)\s*$/, (whole, m: string) => (modes.toUpperCase().includes(m.toUpperCase()) ? '' : whole))
}

/** "Stesen LRT Pasar Seni", "Stesen KL Sentral". */
export function stationLabel(s: { name: string; lines: Array<Pick<LineRef, 'code'>> }) {
  const modes = stationModes(s.lines)
  return `Stesen ${modes ? `${modes} ` : ''}${stationDisplayName(s.name, modes)}`
}

/** "LRT Kelana Jaya Line" → "LRT Kelana Jaya" (same rule as the JM Wishlist line template). */
export const lineDisplayName = (name: string) => name.replace(/\s+line$/i, '').trim()

export const stationTitle = (s: Station) => `Masjid & Surau dekat ${stationLabel(s)}`
export const lineTitle = (l: LineRef) => `Masjid & Surau sepanjang laluan ${lineDisplayName(l.name)}`

/** "2 masjid dan 3 surau", "2 masjid", "3 surau" (empty for none). */
export function placeCounts(list: Array<Pick<StationPlace, 'type'>>) {
  const m = list.filter((p) => placeKind(p) === 'masjid').length
  const s = list.length - m
  return [m && `${m} masjid`, s && `${s} surau`].filter(Boolean).join(' dan ')
}

/** "Pintu A · 5 min jalan kaki", or "5 min jalan kaki" without a named exit. */
export function walkLabel(p: { exitName: string | null; walkMin: number }) {
  return `${p.exitName ? `${p.exitName} · ` : ''}${p.walkMin} min jalan kaki`
}
/** Masjid page "Stesen terdekat": "6 minit (Pintu A)", or "6 minit" without a named exit. */
export function nearestWalkLabel(p: { exitName: string | null; walkMin: number }) {
  return `${p.walkMin} minit${p.exitName ? ` (${p.exitName})` : ''}`
}
/** confidence=check: the walk is shown with the "anggaran" label (SPEC §3, distance honesty). */
export const isEstimate = (p: { confidence: Confidence }) => p.confidence !== 'high'

/** "420 m", "1.2 km". */
export function distanceLabel(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`
}

/** "Kuala Lumpur" or "Petaling, Selangor": district then state, without repeats. */
export function placeArea(p: Pick<StationPlace, 'districtName' | 'stateName'>) {
  const parts = [p.districtName, p.stateName].filter((x): x is string => !!x)
  return [...new Set(parts)].join(', ')
}

/** Solat Jumaat held here: the same rule as the masjid page (`holdsJumaat`). */
export const placeHoldsJumaat = (p: Pick<StationPlace, 'type' | 'name'>) => holdsJumaat(p.type, p.name)

export function stationDescription(p: StationPage) {
  const label = stationLabel(p.station)
  if (!p.places.length) return `Masjid dan surau dalam jarak berjalan kaki dari ${label}, dengan waktu solat hari ini.`
  const first = p.places[0]
  const more = p.places.length > 1 ? ` dan ${p.places.length - 1} lagi` : ''
  return `${placeCounts(p.places)} dalam 15 minit berjalan kaki dari ${label}: ${first.name}${more}. Pintu keluar, masa berjalan dan waktu solat hari ini.`
}

export function lineDescription(p: LinePage) {
  const withPlaces = p.stations.filter((s) => s.places.length > 0)
  const seen = new Map<string, StationPlace>()
  for (const s of withPlaces) for (const x of s.places) seen.set(x.slug ?? x.name, x)
  return `${placeCounts([...seen.values()])} di ${withPlaces.length} stesen sepanjang laluan ${lineDisplayName(p.line.name)}, stesen demi stesen, dalam 15 minit berjalan kaki.`
}

// ---------------------------------------------------------------------------------------------------------------------
// JSON-LD
// ---------------------------------------------------------------------------------------------------------------------

function placeItem(p: StationPlace, position: number) {
  return {
    '@type': 'ListItem',
    position,
    item: {
      // A surau is a prayer hall, not a mosque: PlaceOfWorship (the parent type) for it.
      '@type': placeKind(p) === 'masjid' ? 'Mosque' : 'PlaceOfWorship',
      name: p.name,
      ...(p.slug ? { url: absoluteUrl(`/masjid/${p.slug}`) } : {}),
      geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng },
    },
  }
}

/** TrainStation + ItemList of its places (masjids first, then suraus; each nearest walk first). */
export function stationJsonLd(p: StationPage) {
  const url = absoluteUrl(stationPath(p.station.slug))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TrainStation',
        '@id': `${url}#station`,
        name: stationLabel(p.station),
        url,
        geo: { '@type': 'GeoCoordinates', latitude: p.station.lat, longitude: p.station.lng },
        address: { '@type': 'PostalAddress', addressCountry: 'MY' },
      },
      {
        '@type': 'ItemList',
        '@id': `${url}#masjid`,
        name: stationTitle(p.station),
        numberOfItems: p.places.length,
        itemListOrder: 'https://schema.org/ItemListOrderAscending',
        itemListElement: p.places.map((x, i) => placeItem(x, i + 1)),
      },
    ],
  }
}

/** ItemList of the line's stations in line order. */
export function lineJsonLd(p: LinePage) {
  const url = absoluteUrl(linePath(p.line.code))
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${url}#stations`,
    name: lineTitle(p.line),
    url,
    numberOfItems: p.stations.length,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    itemListElement: p.stations.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      item: {
        '@type': 'TrainStation',
        name: stationLabel(s),
        url: absoluteUrl(stationPath(s.slug)),
        geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng },
      },
    })),
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Sitemap (`/sitemaps/stations`): the backend lists only stations with >= 1 masjid and lines with >= 3 such stations.
// ---------------------------------------------------------------------------------------------------------------------

type Dated = { updatedAt: string }
const dated = (v: Record<string, unknown>): v is Record<string, unknown> & Dated =>
  typeof v.updatedAt === 'string' && Number.isFinite(Date.parse(v.updatedAt))

export function validStationSitemap(body: unknown): { items: Array<{ slug: string } & Dated>; lines: Array<{ code: string } & Dated> } {
  const b = isObj(body) ? body : {}
  const items = (Array.isArray(b.items) ? b.items : [])
    .filter(isObj)
    .filter((i) => typeof i.slug === 'string' && STATION_SLUG.test(i.slug) && dated(i))
    .map((i) => ({ slug: i.slug as string, updatedAt: i.updatedAt as string }))
  const lines = (Array.isArray(b.lines) ? b.lines : [])
    .filter(isObj)
    .filter((l) => typeof l.code === 'string' && LINE_CODE.test(l.code) && dated(l))
    .map((l) => ({ code: l.code as string, updatedAt: l.updatedAt as string }))
  return { items, lines }
}
