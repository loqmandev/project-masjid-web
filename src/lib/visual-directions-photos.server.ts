import { BUNDLED_ASSETS, webpBytes, type AssetMap } from './visual-directions-assets.server'
import { GUIDE_RECORDS, gate, localPreview, previewFlag, type Registry } from './visual-directions.server'

const PATH = /^\/visual-directions\/([a-z0-9-]+)\/([a-z0-9-]+\.webp)$/
const notFound = () =>
  new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } })

async function etagOf(bytes: Uint8Array<ArrayBuffer>) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return `"${Array.from(digest.subarray(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')}"`
}

/**
 * GET/HEAD `/visual-directions/<folder>/<file>.webp`, fail closed.
 * - Gate closed, unknown or unmapped file, or bytes missing: 404, `no-store`, empty body.
 * - Local QA preview (holds open): 200 `private, no-store` + `X-Robots-Tag: noindex, nofollow`.
 * - Release (every hold cleared): 200 `public, max-age=0, must-revalidate` with an ETag, so a
 *   shared cache must revalidate every use and gets a 404 as soon as the gate closes; 304 on a
 *   matching If-None-Match. Indexable (no robots header).
 */
export async function serveGuidePhoto(
  request: Request,
  env: { VISUAL_DIRECTIONS_VENUES?: string },
  flag: string | undefined = previewFlag(),
  registry: Registry = GUIDE_RECORDS,
  assets: AssetMap = BUNDLED_ASSETS,
): Promise<Response> {
  const m = PATH.exec(new URL(request.url).pathname)
  const record = m ? Object.values(registry).find((g) => g.folder === m[1]) : undefined
  if (!m || !record) return notFound()
  const open = gate(record, env.VISUAL_DIRECTIONS_VENUES, localPreview(request.url, flag), assets)
  if (!open || !record.photos.some((p) => p.file === m[2])) return notFound()
  // Read-only resource: any other method on a servable photo is 405 (never the HTML app shell).
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, {
      status: 405,
      headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
  const body = webpBytes(assets[record.folder]?.[m[2]])
  if (!body) return notFound()
  const common = {
    'Content-Type': 'image/webp',
    'Content-Length': String(body.byteLength),
    'X-Content-Type-Options': 'nosniff',
  }
  if (open.mode === 'preview')
    return new Response(request.method === 'HEAD' ? null : body, {
      status: 200,
      headers: { ...common, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    })
  const etag = await etagOf(body)
  const headers = { ...common, 'Cache-Control': 'public, max-age=0, must-revalidate', ETag: etag }
  if (request.headers.get('if-none-match') === etag) {
    const { 'Content-Length': _omit, ...rest } = headers
    return new Response(null, { status: 304, headers: rest })
  }
  return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers })
}
