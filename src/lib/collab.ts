import { APP_BUNDLE_ID, APP_SCHEME } from './app'
import { PLAY_STORE_URL } from './site'

/**
 * Collab web fallback page (JM-044, gsd `SPEC_collab-tracking-links.md` §5, §6.2). A partner's tracking link or poster
 * QR is `https://jejakmasjid.my/collab/<slug>?ref=<code>`. With the app installed the OS opens the app; without it this
 * page shows the Collab from the public intro and hands the same `ref` to the app button. Pure helpers only.
 */

/** Backend Collab slug rule: lowercase words joined by single hyphens, at most 100 characters. */
const COLLAB_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
/** Backend `REF_CODE_PATTERN`: 8 lowercase letters and digits without look-alikes (0 o 1 l i). */
const REF_CODE = /^[abcdefghjkmnpqrstuvwxyz23456789]{8}$/

export function isCollabSlug(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 100 && COLLAB_SLUG.test(value)
}

/** The `ref` query value when it is a well-formed tracking code, otherwise null (the page still works). */
export function collabRef(value: unknown): string | null {
  return typeof value === 'string' && REF_CODE.test(value) ? value : null
}

export type CollabPage = {
  slug: string
  title: string
  tagline: string | null
  partnerName: string
  partnerLabel: string | null
  partnerLogoUrl: string | null
  startsAt: string
  endsAt: string
  bannerUrl: string | null
}

const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v : null)
const isoDate = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null)
/** Only https image URLs; anything else is dropped (no image rather than a broken or foreign scheme). */
function httpsUrl(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 2048) return null
  try {
    return new URL(v).protocol === 'https:' ? v : null
  } catch {
    return null
  }
}

/**
 * Strict read of `GET /api/collabs/:slug/intro`. Only the fields the page shows survive (never consent text,
 * registration fields or ids). Null when the payload is not a usable Collab.
 */
export function validateCollabIntro(body: unknown, slug: string): CollabPage | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const b = body as Record<string, unknown>
  const partner = b.partner && typeof b.partner === 'object' ? (b.partner as Record<string, unknown>) : null
  const title = text(b.title, 200)
  const partnerName = partner ? text(partner.name, 200) : null
  const startsAt = isoDate(b.startsAt)
  const endsAt = isoDate(b.endsAt)
  if (b.slug !== slug || !title || !partnerName || !startsAt || !endsAt) return null
  return {
    slug,
    title,
    tagline: text(b.tagline, 500),
    partnerName,
    partnerLabel: partner ? text(partner.label, 200) : null,
    partnerLogoUrl: partner ? httpsUrl(partner.logoUrl) : null,
    startsAt,
    endsAt,
    bannerUrl: httpsUrl(b.bannerImageUrl) ?? httpsUrl(b.heroImageUrl),
  }
}

export const collabHasEnded = (endsAt: string, now = Date.now()) => Date.parse(endsAt) < now

const MYT_DATE = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'Asia/Kuala_Lumpur',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
/** "1 Jan 2027 to 28 Feb 2027" in Malaysia time (the app's intro uses the same "<start> to <end>" form). */
export function collabDates(startsAt: string, endsAt: string) {
  return `${MYT_DATE.format(new Date(startsAt))} to ${MYT_DATE.format(new Date(endsAt))}`
}

const query = (ref: string | null) => (ref ? `?ref=${ref}` : '')

/** Custom-scheme link the app (2.8.0+) routes to the Collab, keeping the ref (mobile `+native-intent`). */
export function collabAppUrl(slug: string, ref: string | null) {
  return `${APP_SCHEME}://collab/${slug}${query(ref)}`
}

/** Android intent URL: opens the app when installed, otherwise the Play listing. */
export function collabIntentUrl(slug: string, ref: string | null) {
  return (
    `intent://collab/${slug}${query(ref)}` +
    `#Intent;scheme=${APP_SCHEME};package=${APP_BUNDLE_ID};` +
    `S.browser_fallback_url=${encodeURIComponent(PLAY_STORE_URL)};end`
  )
}
