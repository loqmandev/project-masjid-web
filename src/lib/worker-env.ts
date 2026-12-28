import type { AssociationEnv } from './app-association'

/**
 * Reads Worker vars at request time. Imported dynamically so the
 * `cloudflare:workers` module never reaches the client bundle.
 * Server-only: call from a server route handler.
 */
export type WebEnv = AssociationEnv & {
  MASJID_PAGES_ENABLED?: string
  MASJID_AJK_ENABLED?: string
  /** JM-005 /stesen and /laluan pages + their sitemap. Exactly "true" = on; absent/other = 404. JM-006 reads it too. */
  STATION_PAGES_ENABLED?: string
  /** Google Maps Embed API key (public, referrer-restricted). Absent or malformed means no map. */
  GOOGLE_MAPS_EMBED_KEY?: string
  /** About page (/tentang, /en/about): built but unpublished. Exactly "true" = on; absent/other = 404. */
  ABOUT_PAGE_ENABLED?: string
  /** JM-075 visitor template: comma-separated masjid slugs. Unset = no venue. wrangler.jsonc lists MyTOWN only; release still needs every evidence hold cleared. */
  VISUAL_DIRECTIONS_VENUES?: string
  // Dedicated development-support configuration; never the Shop account or a browser key.
  SUPPORT_CHIP_MODE?: string
  SUPPORT_CHIP_BRAND_ID?: string
  SUPPORT_CHIP_SECRET?: string
  SUPPORT_CHIP_LIMITER?: { limit(input: { key: string }): Promise<{ success: boolean }> }
  JM_API_BASE?: string
  JM_API?: { fetch(request: Request): Promise<Response> }
}
export async function getWorkerEnv(): Promise<WebEnv> {
  const { env } = await import('cloudflare:workers')
  return env as WebEnv
}
