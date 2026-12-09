import { SITE } from './site'
import { getSitemapCount, getSitemapPage, getStationSitemap, getVenueSitemap, validSitemapPage, validSlug } from './jm-api'
import { linePath, stationPagesEnabled, stationPath, validStationSitemap } from './stations'
import { getWorkerEnv } from './worker-env'
export const xmlEscape = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&apos;',
      })[c]!,
  )
export function sitemapIndex(total = 0, pageSize = 5000, venues = false, stations = false) {
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/sitemap-pages.xml', '/sitemaps/blog', ...Array.from({ length: Math.min(999, Math.ceil(total / pageSize)) }, (_, i) => `/sitemaps/masjid/${i + 1}`), ...(venues ? ['/sitemaps/venues'] : []), ...(stations ? ['/sitemaps/stations'] : [])].map((p) => `<sitemap><loc>${SITE.url}${p}</loc></sitemap>`).join('')}</sitemapindex>`
}
export function sitemapUrls(items: { slug: string; lastmod: string }[]) {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.map((i) => `<url><loc>${xmlEscape(`${SITE.url}/masjid/${i.slug}`)}</loc><lastmod>${xmlEscape(i.lastmod)}</lastmod></url>`).join('')}</urlset>`
}
const response = (body: string, status = 200, cacheControl = 'no-store') =>
  new Response(body, {
    status,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  })
function validPagination(p: { total: number; pageSize: number }) {
  return (
    Number.isSafeInteger(p.total) &&
    p.total >= 0 &&
    Number.isSafeInteger(p.pageSize) &&
    p.pageSize > 0
  )
}
export function validVenueItems(body: unknown) {
  const items = (body as { items?: unknown } | null)?.items
  if (!Array.isArray(items)) return []
  return items.filter(
    (i): i is { slug: string; updatedAt: string } =>
      !!i &&
      typeof i.slug === 'string' &&
      validSlug(i.slug) &&
      typeof i.updatedAt === 'string' &&
      Number.isFinite(Date.parse(i.updatedAt)),
  )
}
export function venueSitemapUrls(items: { slug: string; updatedAt: string }[]) {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.map((i) => `<url><loc>${xmlEscape(`${SITE.url}/surau/${i.slug}`)}</loc><lastmod>${new Date(i.updatedAt).toISOString()}</lastmod></url>`).join('')}</urlset>`
}
export async function venueSitemapResponse() {
  const r = await getVenueSitemap()
  if (r.status === 200 && r.body && Array.isArray(r.body.items))
    return response(venueSitemapUrls(validVenueItems(r.body)))
  return response('', r.status === 503 ? 503 : 404)
}
export async function sitemapIndexResponse() {
  const env = await getWorkerEnv()
  if (env.MASJID_PAGES_ENABLED !== 'true') return response(sitemapIndex())
  // /sitemaps/venues is always listed while pages are on; an empty one is a valid urlset.
  // /sitemaps/stations only with STATION_PAGES_ENABLED="true" (JM-005).
  const stations = stationPagesEnabled(env)
  const r = await getSitemapCount()
  return r.status === 200 && r.body && validPagination(r.body)
    ? response(sitemapIndex(r.body.total, r.body.pageSize, true, stations))
    : response(sitemapIndex(0, 5000, true, stations), 200, 'public, max-age=300')
}
/** Line pages first, then station pages. Lines/stations come only from the backend's indexable lists. */
export function stationSitemapUrls(s: ReturnType<typeof validStationSitemap>) {
  const url = (path: string, updatedAt: string) =>
    `<url><loc>${xmlEscape(`${SITE.url}${path}`)}</loc><lastmod>${new Date(updatedAt).toISOString()}</lastmod></url>`
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[
    ...s.lines.map((l) => url(linePath(l.code), l.updatedAt)),
    ...s.items.map((i) => url(stationPath(i.slug), i.updatedAt)),
  ].join('')}</urlset>`
}
/** `/sitemaps/stations`: 404 unless STATION_PAGES_ENABLED="true". */
export async function stationSitemapResponse() {
  const env = await getWorkerEnv()
  if (!stationPagesEnabled(env)) return response('', 404)
  const r = await getStationSitemap()
  if (r.status === 200 && r.body) return response(stationSitemapUrls(validStationSitemap(r.body)))
  return response('', r.status === 503 ? 503 : 404)
}
export async function sitemapPageResponse(n: string) {
  if (!validSitemapPage(n)) return response('', 404)
  const r = await getSitemapPage(n)
  return r.status === 200 &&
    r.body &&
    validPagination(r.body) &&
    Number(n) <= Math.ceil(r.body.total / r.body.pageSize)
    ? response(sitemapUrls(r.body.items))
    : response('', r.status === 503 ? 503 : 404)
}
