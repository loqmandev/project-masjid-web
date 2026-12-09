import { setResponseHeader } from '@tanstack/react-start/server'
import { notFound, redirect } from '@tanstack/react-router'
import { getLinePage, getPrayerTimes, getStationPage } from './jm-api'
import { validEmbedKey } from './embed-map'
import { validPrayerTimes } from './masjid-format'
import {
  linePath,
  normalizeLineCode,
  stationPagesEnabled,
  validStationSlug,
  validateLinePage,
  validateStationPage,
} from './stations'
import { renderLinePageHtml } from './line-page-html'
import { lineHeadMeta } from './station-seo'
import { getWorkerEnv } from './worker-env'

/**
 * JM-005 loaders. STATION_PAGES_ENABLED other than "true" = 404 before any backend call. A backend 404 (unknown
 * station, or TRANSIT_STATIONS_ENABLED off) is a 404 here; anything else unusable is the "resting" page.
 */
function unavailable(): never {
  setResponseHeader('Cache-Control', 'no-store')
  throw new Error('JM_API_UNAVAILABLE')
}

export async function stationLoader(slug: string) {
  const env = await getWorkerEnv()
  if (!stationPagesEnabled(env) || !validStationSlug(slug)) throw notFound()
  const r = await getStationPage(slug)
  if (r.status === 404) throw notFound()
  const page = r.status === 200 ? validateStationPage(r.body) : null
  if (!page) return unavailable()
  // The backend resolves by exact slug; a different slug back would be a rename.
  if (page.station.slug !== slug) throw redirect({ href: `/stesen/${page.station.slug}`, statusCode: 301 })
  const prayers = await getPrayerTimes(page.station.lat, page.station.lng)
  return {
    page,
    prayers: prayers.status === 200 ? validPrayerTimes(prayers.body) : null,
    mapKey: validEmbedKey(env.GOOGLE_MAPS_EMBED_KEY),
    // "Simpan ke JM Wishlist" shows only once the app that opens /wishlist links is live (same var as the AASA claim).
    wishlist: env.WISHLIST_APP_LINKS === 'true',
  }
}

export async function lineLoader(raw: string) {
  const env = await getWorkerEnv()
  const code = normalizeLineCode(raw)
  if (!stationPagesEnabled(env) || !code) throw notFound()
  // One URL per line: /laluan/kj.
  if (raw !== code.toLowerCase()) throw redirect({ href: linePath(code), statusCode: 301 })
  const r = await getLinePage(code)
  if (r.status === 404) throw notFound()
  const page = r.status === 200 ? validateLinePage(r.body) : null
  if (!page) return unavailable()
  return { page, wishlist: env.WISHLIST_APP_LINKS === 'true' }
}

/** /laluan for the route: head fields + the body as static HTML (the page data itself is not sent to the client). */
export async function lineIslandLoader(raw: string) {
  const { page, wishlist } = await lineLoader(raw)
  return { head: lineHeadMeta(page), html: renderLinePageHtml(page, wishlist) }
}
