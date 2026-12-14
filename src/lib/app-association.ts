import { APP_BUNDLE_ID } from './app'

/**
 * iOS Universal Links (apple-app-site-association) and Android App Links
 * (assetlinks.json) for the Prayer Circle invite, JM Wishlist, Collab and station/line
 * page paths. (Android App Links verify the whole host: which paths open the app
 * is decided by the app's intent filters, not by assetlinks.json.)
 *
 * Fail closed: each builder returns `null` when its Worker var is missing or
 * malformed, and the route answers 404. A document with a placeholder or wrong
 * ID would be cached by the OS and silently break verification, so it is
 * better to publish nothing at all.
 */

/** Prayer Circle invites. */
export const INVITE_PATH_PATTERN = '/prayer-circles/invite/*'
/**
 * JM Wishlist share/import pages (JM-008). The app handles them from the first store build after 2.6.3 (native
 * associated-domains / intent-filter paths). Until then the pages use the custom-scheme fallback, and the AASA
 * claims `/wishlist/*` only when the `WISHLIST_APP_LINKS` var is exactly "true" (default off), so setting
 * APPLE_TEAM_ID never sends /wishlist links to app builds that cannot open them.
 */
export const WISHLIST_PATH_PATTERN = '/wishlist/*'
/**
 * Collab tracking links and poster QR codes (JM-044, D25). Android already claims `/collab/` through the 2.8.0 intent
 * filter (assetlinks lists no paths). iOS needs the AASA to claim it; that waits for the `COLLAB_APP_LINKS` var (exactly
 * "true", default off) so older iOS builds that have no Collab routes are never sent these links. Until then iOS shows
 * the web fallback page, whose button opens the app by custom scheme with the same `ref`.
 */
export const COLLAB_PATH_PATTERN = '/collab/*'
/**
 * Station and line pages (JM-042): `/stesen/<slug>` opens the app's station ticket, `/laluan/<code>` its line screen.
 * Only app builds with JM-042 map these https links; older builds would open on Home. So, like `/wishlist/*`, the AASA
 * claims them only when the `STATION_APP_LINKS` var is exactly "true" (default off). `/wishlist/stesen/*` is a
 * different path and is never matched by these patterns (AASA paths match from the start).
 */
export const STATION_PATH_PATTERNS = ['/stesen/*', '/laluan/*'] as const
/** Every path the app may claim. Everything else on the site stays on the web. */
export const APP_PATH_PATTERNS = [INVITE_PATH_PATTERN, WISHLIST_PATH_PATTERN, COLLAB_PATH_PATTERN, ...STATION_PATH_PATTERNS] as const

/**
 * The paths the AASA claims for this env: invites always, `/wishlist/*` only with WISHLIST_APP_LINKS="true",
 * `/collab/*` only with COLLAB_APP_LINKS="true", `/stesen/*` and `/laluan/*` only with STATION_APP_LINKS="true".
 */
export function appPathPatterns(env: AssociationEnv): string[] {
  return [
    INVITE_PATH_PATTERN,
    ...(env.WISHLIST_APP_LINKS === 'true' ? [WISHLIST_PATH_PATTERN] : []),
    ...(env.COLLAB_APP_LINKS === 'true' ? [COLLAB_PATH_PATTERN] : []),
    ...(env.STATION_APP_LINKS === 'true' ? STATION_PATH_PATTERNS : []),
  ]
}

const TEAM_ID = /^[A-Z0-9]{10}$/
const SHA256_FINGERPRINT = /^[0-9A-F]{2}(?::[0-9A-F]{2}){31}$/

export type AssociationEnv = {
  APPLE_TEAM_ID?: unknown
  ANDROID_SHA256_CERT_FINGERPRINTS?: unknown
  /** "true" adds `/wishlist/*` to the AASA. Anything else (or unset) leaves it out. */
  WISHLIST_APP_LINKS?: unknown
  /** "true" adds `/collab/*` to the AASA (JM-044). Anything else (or unset) leaves it out. */
  COLLAB_APP_LINKS?: unknown
  /** "true" adds `/stesen/*` and `/laluan/*` to the AASA (JM-042). Anything else (or unset) leaves them out. */
  STATION_APP_LINKS?: unknown
}

export function parseAppleTeamId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const value = raw.trim()
  return TEAM_ID.test(value) ? value : null
}

/**
 * Comma-separated `AA:BB:…` SHA-256 fingerprints (32 pairs each). Case is
 * normalised to upper. Any malformed entry rejects the whole list, so a typo
 * never ships a partial document.
 */
export function parseAndroidFingerprints(raw: unknown): string[] | null {
  if (typeof raw !== 'string') return null
  const parts = raw
    .split(',')
    .map((part) => part.trim().toUpperCase())
    .filter(Boolean)
  if (parts.length === 0) return null
  if (!parts.every((part) => SHA256_FINGERPRINT.test(part))) return null
  return [...new Set(parts)]
}

export function buildAppleAppSiteAssociation(env: AssociationEnv) {
  const teamId = parseAppleTeamId(env.APPLE_TEAM_ID)
  if (!teamId) return null
  return {
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.${APP_BUNDLE_ID}`],
          components: appPathPatterns(env).map((path) => ({ '/': path })),
        },
      ],
    },
  }
}

export function buildAssetLinks(env: AssociationEnv) {
  const fingerprints = parseAndroidFingerprints(env.ANDROID_SHA256_CERT_FINGERPRINTS)
  if (!fingerprints) return null
  return [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: APP_BUNDLE_ID,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ]
}

/** 200 JSON with a one-hour cache, or a bare 404 that is not cached. */
export function associationResponse(document: unknown) {
  if (document === null || document === undefined) {
    return new Response('Not found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    })
  }
  return new Response(JSON.stringify(document), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
