import type { PublicMasjidPage } from './masjid-types'
import { SITE } from './site'

/**
 * JM-075 visual surau directions: client-safe part. This module holds no guide records, evidence,
 * approvals or release holds; those live in `visual-directions.server.ts` and reach the page only
 * as a `GuideView` built by the loader when the gate is open (see that module).
 */

export const FLOOR_CODES = ['G', 'L1', 'L2', 'L3'] as const
export type FloorCode = (typeof FLOOR_CODES)[number]
export type RouteMode = 'lift' | 'escalator'

/** Public data for one rendered guide. `preview` = local QA only, holds open, never indexed. */
export type GuideView = {
  slug: string
  mode: 'preview' | 'release'
  answer: string
  /** Malay search description (REQ-21). */
  description: string
  destination: string
  zone: string
  unsure: string
  arrivalText: string
  /** "Lift and escalator routes confirmed on site · …", built from the stored source. */
  confirmation: string | null
  routes: { from: FloorCode; mode: RouteMode; landmark: string }[]
  photos: GuidePhotoView[]
  roomLabel: string
  esolatZone: string
  esolatZoneName: string
  /** Release only: the approved share image with its real size and alt text. */
  og: { src: string; width: number; height: number; alt: string } | null
  /** Preview only: open release holds, shown in the preview banner. Empty in release. */
  holds: string[]
}
export type GuidePhotoView = {
  src: string
  width: number
  height: number
  caption: string
  alt: string
  /** Preview only: this photo still has an open hold. Always false in release. */
  held: boolean
}

/** Route rows by starting floor, lift first. A floor with no verified mode still appears (fallback). */
export function routesByFloor(guide: Pick<GuideView, 'routes'>) {
  return FLOOR_CODES.map((floor) => ({
    floor,
    lift: guide.routes.find((r) => r.from === floor && r.mode === 'lift') ?? null,
    escalator: guide.routes.find((r) => r.from === floor && r.mode === 'escalator') ?? null,
  }))
}

/**
 * The template shows only its own sanitized photos, so the page payload drops every unreviewed
 * image (listing, AJK cover, room, facility proof, program poster, sponsor logo) before it
 * reaches the HTML or hydration data. Text is kept: program titles, dates, sponsor names and
 * facility proof-photo counts (the trust line says the photos are not shown).
 */
export function withoutRawPhotos<
  T extends Pick<PublicMasjidPage, 'photos' | 'profile' | 'rooms' | 'facilities'> & Partial<Pick<PublicMasjidPage, 'upcomingPrograms'>>,
>(
  page: T,
): T {
  return {
    ...page,
    photos: [],
    profile: page.profile ? { ...page.profile, coverUrl: null } : page.profile,
    ...(page.rooms ? { rooms: page.rooms.map((r) => ({ ...r, photos: [] })) } : {}),
    ...(Array.isArray(page.facilities)
      ? { facilities: page.facilities.map((f) => ({ ...f, photos: [] })) }
      : {}),
    ...(Array.isArray(page.upcomingPrograms)
      ? { upcomingPrograms: page.upcomingPrograms.map((p) => ({ ...p, posterUrl: null, sponsorLogoUrl: null })) }
      : {}),
  }
}

const KL = 'Asia/Kuala_Lumpur'
export const klDate = (t: number) => new Intl.DateTimeFormat('sv-SE', { timeZone: KL }).format(new Date(t))
/** Server prayer times only when they are for today in Kuala Lumpur; otherwise null (REQ-13). */
export function prayersForToday<T extends Record<string, string>>(times: T | null, now: number): T | null {
  if (!times?.subuh) return null
  const t = Date.parse(times.subuh)
  return Number.isFinite(t) && klDate(t) === klDate(now) ? times : null
}

/** Correction mail: venue, room and starting floor only; never location data (REQ-16). */
export function reportHref(guide: Pick<GuideView, 'slug' | 'roomLabel'>, floor: FloorCode | 'unsure' | null) {
  const from = floor === null ? 'not chosen' : floor === 'unsure' ? 'Not sure' : floor
  const subject = `Directions correction: ${guide.roomLabel}`
  const body = [
    `Page: ${SITE.url}/masjid/${guide.slug}`,
    `Prayer room: ${guide.roomLabel}`,
    `Starting floor: ${from}`,
    '',
    'What was wrong?',
    '',
  ].join('\n')
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/**
 * JAKIM e-Solat home page. Checked 22 Dec 2026: its "today" panel loads zone WLY01 by default
 * (`var defaultzone = 'WLY01'`) unless the visitor saved another zone. No zone deep link exists.
 */
export const ESOLAT_URL = 'https://www.e-solat.gov.my/'
