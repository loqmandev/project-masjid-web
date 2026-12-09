import { APP_BUNDLE_ID, APP_SCHEME } from './app'
import { PLAY_STORE_URL } from './site'

/**
 * JM Wishlist pages (JM-008, SPEC_jm-wishlist.md §6).
 *
 * - `/wishlist/<code>`: a list someone shared. Unlike the Prayer Circle invite page, this page fetches the list
 *   server-side and shows it (the content is the point of sharing). noindex, no-store, no-referrer, no canonical.
 * - `/wishlist/stesen/<slug>` and `/wishlist/laluan/<code>`: hand a station/line template to the app.
 *   noindex only, no canonical; they link back to the indexable `/stesen/<slug>` and `/laluan/<code>` pages.
 *
 * The app import link is the custom scheme `jejakmasjidmobile://wishlist/import?source=&ref=` until a store build
 * claims `/wishlist/*` as an app link. Never log a share code.
 */

export type WishlistSource = 'share' | 'station' | 'line'

/** Same alphabet as Prayer Circle invite codes (no I, L, O, U). */
const SHARE_CODE = /^[ABCDEFGHJKMNPQRSTVWXYZ0-9]{10}$/
const STATION_SLUG = /^(?!-)(?!.*--)(?!.*-$)[a-z0-9-]{2,100}$/
const LINE_CODE = /^[A-Za-z]{2,5}$/

export function normalizeShareCode(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const code = raw.trim().replace(/[\s-]+/g, '').toUpperCase()
  return SHARE_CODE.test(code) ? code : null
}

export const validStationSlug = (s: string) => STATION_SLUG.test(s)
/** Line codes are matched case-insensitively by the backend; the page uses the upper-case form. */
export function normalizeLineCode(raw: string): string | null {
  return LINE_CODE.test(raw) ? raw.toUpperCase() : null
}

/** `ABCDE12345` → `ABCDE 12345`. */
export function formatShareCode(code: string) {
  return `${code.slice(0, 5)} ${code.slice(5)}`
}

/** Custom-scheme link the app (first store build after 2.6.3) handles. Older apps ignore it and open on Home. */
export function appImportUrl(source: WishlistSource, ref: string) {
  return `${APP_SCHEME}://wishlist/import?source=${source}&ref=${encodeURIComponent(ref)}`
}

/** Android intent URL: opens the app when installed, else the Play listing. */
export function androidImportIntentUrl(source: WishlistSource, ref: string) {
  return (
    `intent://wishlist/import?source=${source}&ref=${encodeURIComponent(ref)}` +
    `#Intent;scheme=${APP_SCHEME};package=${APP_BUNDLE_ID};` +
    `S.browser_fallback_url=${encodeURIComponent(PLAY_STORE_URL)};end`
  )
}

// ---------------------------------------------------------------------------------------------------------------------
// Payload validation (backend /api/public/wishlists/*). Invalid entries are dropped; an invalid envelope is null.
// ---------------------------------------------------------------------------------------------------------------------

export type WishlistPlace = {
  slug: string | null
  name: string
  type: string | null
  districtName: string | null
  stateName: string | null
  walkMin?: number
  /** `check` = walk time is an estimate ("anggaran"). */
  confidence?: 'high' | 'check'
}
export type SharedWishlist = { name: string; masjids: WishlistPlace[] }
export type StationTemplate = { name: string; station: { slug: string; name: string }; places: WishlistPlace[]; dropped: number }
export type LineTemplate = {
  name: string
  line: { code: string; name: string; colour: string | null }
  stations: Array<{ slug: string; name: string; places: WishlistPlace[] }>
  count: number
  dropped: number
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.trim() && v.length <= max ? v : null)
const optStr = (v: unknown, max = 200): string | null => (typeof v === 'string' && v.length <= max ? v.trim() || null : null)
const count = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0)

function place(v: unknown, withWalk: boolean): WishlistPlace | null {
  if (!isObj(v)) return null
  const name = str(v.name)
  if (!name) return null
  const slug = typeof v.slug === 'string' && STATION_SLUG.test(v.slug) ? v.slug : null
  const out: WishlistPlace = {
    slug,
    name,
    type: optStr(v.type, 40),
    districtName: optStr(v.districtName),
    stateName: optStr(v.stateName),
  }
  if (withWalk) {
    if (typeof v.walkMin !== 'number' || !Number.isFinite(v.walkMin) || v.walkMin < 0 || v.walkMin > 60) return null
    out.walkMin = Math.round(v.walkMin)
    out.confidence = v.confidence === 'high' ? 'high' : 'check'
  }
  return out
}
const places = (v: unknown, withWalk: boolean, max: number) =>
  (Array.isArray(v) ? v : [])
    .slice(0, max)
    .map((p) => place(p, withWalk))
    .filter((p): p is WishlistPlace => p !== null)

export function validateSharedWishlist(body: unknown): SharedWishlist | null {
  if (!isObj(body)) return null
  const name = str(body.name, 60)
  if (!name || !Array.isArray(body.masjids)) return null
  return { name, masjids: places(body.masjids, false, 100) }
}

export function validateStationTemplate(body: unknown): StationTemplate | null {
  if (!isObj(body) || body.kind !== 'station' || !isObj(body.station)) return null
  const name = str(body.name, 100)
  const slug = typeof body.station.slug === 'string' && STATION_SLUG.test(body.station.slug) ? body.station.slug : null
  const stationName = str(body.station.name, 100)
  if (!name || !slug || !stationName) return null
  const list = places(body.places, true, 100)
  if (!list.length) return null
  return { name, station: { slug, name: stationName }, places: list, dropped: count(body.dropped) }
}

export function validateLineTemplate(body: unknown): LineTemplate | null {
  if (!isObj(body) || body.kind !== 'line' || !isObj(body.line) || !Array.isArray(body.stations)) return null
  const name = str(body.name, 100)
  const code = typeof body.line.code === 'string' ? normalizeLineCode(body.line.code) : null
  const lineName = str(body.line.name, 100)
  if (!name || !code || !lineName) return null
  const colour = typeof body.line.colour === 'string' && /^#[0-9A-Fa-f]{6}$/.test(body.line.colour) ? body.line.colour : null
  const stations = body.stations
    .slice(0, 200)
    .map((s) => {
      if (!isObj(s)) return null
      const slug = typeof s.slug === 'string' && STATION_SLUG.test(s.slug) ? s.slug : null
      const sName = str(s.name, 100)
      if (!slug || !sName) return null
      const list = places(s.places, true, 100)
      return list.length ? { slug, name: sName, places: list } : null
    })
    .filter((s): s is LineTemplate['stations'][number] => s !== null)
  if (!stations.length) return null
  const total = stations.reduce((n, s) => n + s.places.length, 0)
  return { name, line: { code, name: lineName, colour }, stations, count: total, dropped: count(body.dropped) }
}

/** "Kuala Lumpur" or "Petaling, Selangor": district then state, without repeats. */
export function placeArea(p: Pick<WishlistPlace, 'districtName' | 'stateName'>) {
  const parts = [p.districtName, p.stateName].filter((x): x is string => !!x)
  return [...new Set(parts.map((x) => x.trim()))].join(', ')
}

/** "masjid dan surau" wording for counts: "8 masjid dan surau". */
export function placeCountLabel(n: number) {
  return `${n} masjid dan surau`
}
