import { BUNDLED_ASSETS, assetSha256, webpBytes, webpSize, type AssetMap } from './visual-directions-assets.server'
import { klDate, type FloorCode, type GuideView, type RouteMode } from './visual-directions'

/**
 * JM-075 visual surau directions: SERVER-ONLY guide records, evidence and release holds.
 * Imported only from server function handlers and server routes, so none of this reaches the
 * client bundle; the page receives a `GuideView` (public fields only) when the gate is open.
 *
 * Gate (fail closed). A page uses the template only when:
 * 1. its slug is in the Worker var `VISUAL_DIRECTIONS_VENUES` (comma-separated; wrangler.jsonc lists MyTOWN only), and
 * 2. a guide record exists (INV-7: no blanket rollout), and
 * 3. EITHER `releaseHolds(record)` is empty → **release** (indexable page, approved photos,
 *    approved share image), OR the request is a local QA **preview**: a build made with
 *    `VITE_JM075_LOCAL_PREVIEW=1` AND a loopback request host. Preview pages are noindex, their
 *    photos `private, no-store, noindex`, and every open hold is shown.
 *
 * Holds are derived from the records and the bundled assets, so they cannot be cleared by
 * editing a list. Nothing here asserts an approval that was not given: the owner confirmed the
 * routes on 22 Dec 2026 (no visit date). No photo permission, area clearance or dated G1 photo
 * has been supplied. Photos are private build inputs (see visual-directions-assets.server.ts);
 * a photo whose bytes are missing is a hold and is left out of every view.
 */

export type RouteSource = {
  /** Only on-site sources can verify a route (INV-2). */
  type: 'onsite_visit' | 'onsite_photo'
  /** Who confirmed it (role, never a name). */
  by: string
  /** Date the confirmation was recorded (YYYY-MM-DD). Not a capture or visit date. */
  recordedAt: string
  /** Date of the site visit itself, when known. Never guessed. */
  visitedAt: string | null
}
/** A dated on-site capture. `capturedAt` is the day the photo/visit evidence was taken (YYYY-MM-DD). */
export type Evidence = { ref: string; capturedAt: string }
export type RouteRecord = {
  from: FloorCode
  mode: RouteMode
  landmark: string
  status: 'verified' | 'unverified'
  source: RouteSource
  /** G1: dated on-site photo of this landmark. null = not supplied. */
  photoEvidence: Evidence | null
}
export type PhotoRecord = {
  /** File in the private build input `private-media/visual-directions/<folder>/` (bundled, never static). */
  file: string
  /** Manifest: SHA-256 of the exact bundled bytes. Every clearance below names the bytes it covers. */
  sha256: string
  width: number
  height: number
  category: 'entrance' | 'interior'
  caption: string
  alt: string
  /**
   * Privacy rule (AT-07, INV-3): only a person-free photo is releasable, recorded as
   * `status: 'none'` AND `residual: null` for these exact bytes. `redacted` (a blurred person is
   * still visible) is a permanent hold until replaced by a person-free crop or photo; there is no
   * approval or exception path. Missing or contradictory values fail closed.
   */
  people: { status: 'none' | 'redacted' | 'pending'; residual: 'silhouette' | 'person' | null; checkedSha256: string | null }
  /** Contributor permission for public use of these exact bytes, with a recorded reference. */
  permission: { status: 'pending' | 'granted'; ref: string | null; sha256: string | null }
  /** Interiors: dated on-site confirmation that the area is not a women's area (INV-4), for these bytes. */
  area: { status: 'not_applicable' | 'pending' | 'cleared'; evidence: Evidence | null; sha256: string | null }
}
export type GuideRecord = {
  slug: string
  folder: string
  answer: string
  description: string
  destination: string
  zone: string
  routes: RouteRecord[]
  unsure: string
  arrival: { text: string; source: RouteSource }
  /** G1 site checks beyond the route landmarks, each a dated on-site capture. */
  siteChecks: {
    blueZoneSignage: Evidence | null
    arrivalWallDoor: Evidence | null
    entranceAccess: Evidence | null
    hours: Evidence | null
  }
  photos: PhotoRecord[]
  /** Share image once released: one of `photos`, with accurate alt text. */
  og: { file: string; alt: string }
  roomLabel: string
  esolatZone: string
  esolatZoneName: string
}

/** A release needs exactly this many photos, all mapped, validated and cleared. */
export const REQUIRED_PHOTOS = 7

// The owner confirmed on 22 Dec 2026 that the G/L1/L2/L3 lift and escalator approaches were
// verified on site; the visit date was not supplied, so it stays null.
const OWNER_ONSITE: RouteSource = { type: 'onsite_visit', by: 'Owner', recordedAt: '2026-12-22', visitedAt: null }
const route = (from: FloorCode, mode: RouteMode, landmark: string): RouteRecord => ({
  from,
  mode,
  landmark,
  status: 'verified',
  source: OWNER_ONSITE,
  photoEvidence: null,
})
/**
 * Photo record helper. The people check is never derived: without an explicit `people` record the
 * photo is `pending` (held). A passed check must name, literally, the sha256 of the bytes that
 * were actually looked at, so a manifest rehash leaves the old check stale (held).
 */
export const photo = (
  file: string,
  sha256: string,
  width: number,
  height: number,
  rest: Pick<PhotoRecord, 'category' | 'caption' | 'alt'> & Partial<Pick<PhotoRecord, 'people'>>,
): PhotoRecord => ({
  file,
  sha256,
  width,
  height,
  people: { status: 'pending', residual: null, checkedSha256: null },
  permission: { status: 'pending', ref: null, sha256: null },
  area: { status: rest.category === 'interior' ? 'pending' : 'not_applicable', evidence: null, sha256: null },
  ...rest,
})
// In-house visual checks (22 Dec 2026) of these exact derivative bytes: no person in frame.
const noPersonSeen = (checkedSha256: string): PhotoRecord['people'] => ({ status: 'none', residual: null, checkedSha256 })

export const MYTOWN_RECORD: GuideRecord = {
  slug: 'surau-mytown-shopping-centre-kuala-lumpur',
  folder: 'mytown',
  answer: 'Level 5 · Blue Zone',
  description:
    'Lokasi: Level 5, Blue Zone, dinding biru SURAU. Naik lif atau eskalator dari G, L1, L2 atau L3. Waktu solat dan foto di Jejak Masjid.',
  destination: 'Level 5',
  zone: 'Blue Zone',
  routes: [
    route('G', 'lift', 'In front of Chagee'),
    route('G', 'escalator', 'In front of Padini'),
    route('L1', 'lift', 'Beside Travel House'),
    route('L1', 'escalator', 'In front of Urban Juicer'),
    route('L2', 'lift', 'At K-Skin'),
    route('L2', 'escalator', 'In front of Go Noodle'),
    route('L3', 'lift', 'Behind Mee Tarik Warisan Asli'),
    route('L3', 'escalator', 'In front of Baby Cami Sushi'),
  ],
  unsure: 'Follow the Blue Zone signs to the lift and go up to Level 5.',
  arrival: {
    text: 'On Level 5, look for the blue wall that reads SURAU, Level 5, Blue Zone. The surau door is on the right of the wall.',
    source: OWNER_ONSITE,
  },
  siteChecks: { blueZoneSignage: null, arrivalWallDoor: null, entranceAccess: null, hours: null },
  photos: [
    photo('01-entrance-sign.webp', '699e4f317257b4441599f803e78507554f6698dd660cd6f6c391f3aceef75f4a', 387, 516, {
      category: 'entrance',
      caption: 'Entrance · The blue SURAU wall on Level 5, Blue Zone, with the door on the right',
      alt: 'Blue wall reading SURAU, Level 5, Blue Zone, with the surau door on the right',
      people: noPersonSeen('699e4f317257b4441599f803e78507554f6698dd660cd6f6c391f3aceef75f4a'),
    }),
    // Person-free crop of the surau door (replaces the earlier blurred wide view).
    photo('02-entrance-door.webp', '018a05aca128b3872949e1f367183793fb4ebb50059461e56e06120529cb78e0', 284, 355, {
      category: 'entrance',
      caption: 'Entrance · The surau door with its SURAU sign',
      alt: 'White surau door with a green SURAU sign, set in the blue wall',
      people: noPersonSeen('018a05aca128b3872949e1f367183793fb4ebb50059461e56e06120529cb78e0'),
    }),
    photo('03-interior-mats.webp', '72a663de10a3d49ffa0da5f0d1d0b4ece3eecc5b704384cb2ea4669a7ea06dde', 480, 768, {
      category: 'interior',
      caption: 'Inside · Mats beside the patterned partitions',
      alt: 'Mats on the floor in front of white geometric partition panels',
      people: noPersonSeen('72a663de10a3d49ffa0da5f0d1d0b4ece3eecc5b704384cb2ea4669a7ea06dde'),
    }),
    photo('04-interior-partition-wall.webp', '837e4509e54517db3413c0b01d324951719ede55cc0137027ec656d6922a2d31', 516, 470, {
      category: 'interior',
      caption: 'Inside · Patterned partition wall',
      alt: 'Lit geometric partition panels along an inside wall',
      people: noPersonSeen('837e4509e54517db3413c0b01d324951719ede55cc0137027ec656d6922a2d31'),
    }),
    photo('05-interior-exit-sign.webp', '89ffcc3261861acd309596a1a6e5b909429f4e12dd49ed8d8ae163a5b8557192', 576, 590, {
      category: 'interior',
      caption: 'Inside · Keluar / Out sign on a pillar',
      alt: 'Keluar / Out exit sign on a pillar beside patterned partitions',
      people: noPersonSeen('89ffcc3261861acd309596a1a6e5b909429f4e12dd49ed8d8ae163a5b8557192'),
    }),
    photo('06-interior-partitions.webp', '2d425f0ad1160d5e4e53122aec3a42969df91df9e70e9b126a36f37fbd1df6bd', 576, 530, {
      category: 'interior',
      caption: 'Inside · Geometric partitions',
      alt: 'Close view of white geometric partitions inside the surau',
      people: noPersonSeen('2d425f0ad1160d5e4e53122aec3a42969df91df9e70e9b126a36f37fbd1df6bd'),
    }),
    photo('07-interior-ceiling.webp', 'aa8f33e37817f8761e60a3e043bfb252f30d17db857b20151ae3952e5020db98', 1022, 380, {
      category: 'interior',
      caption: 'Inside · Ceiling above the patterned wall',
      alt: 'Ceiling with downlights above the top of a patterned wall',
      people: noPersonSeen('aa8f33e37817f8761e60a3e043bfb252f30d17db857b20151ae3952e5020db98'),
    }),
  ],
  og: { file: '01-entrance-sign.webp', alt: 'Blue wall reading SURAU, Level 5, Blue Zone, with the surau door on the right' },
  roomLabel: 'Surau MyTOWN Shopping Centre, Level 5, Blue Zone',
  esolatZone: 'WLY01',
  esolatZoneName: 'Kuala Lumpur, Putrajaya',
}

export type Registry = Record<string, GuideRecord>
export const GUIDE_RECORDS: Registry = { [MYTOWN_RECORD.slug]: MYTOWN_RECORD }

// ------------------------------------------------------------------------------- validation

const DATE = /^\d{4}-\d{2}-\d{2}$/
/** A real calendar date, not after today in Kuala Lumpur. */
export function validPastDate(s: unknown, now = Date.now()): s is string {
  if (typeof s !== 'string' || !DATE.test(s)) return false
  const t = Date.parse(`${s}T00:00:00Z`)
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s && s <= klDate(now)
}
const validEvidence = (e: Evidence | null | undefined, now: number) =>
  !!e && typeof e.ref === 'string' && e.ref.trim().length > 0 && validPastDate(e.capturedAt, now)
const isOnsite = (s: RouteSource) => (s.type === 'onsite_visit' || s.type === 'onsite_photo') && !!s.recordedAt
const SHA = /^[0-9a-f]{64}$/

/**
 * Per-photo holds (people, permission, area). Every clearance must name the manifest SHA-256 of
 * this photo; anything missing, unknown or contradictory is a hold (fail closed).
 */
export function photoHolds(p: PhotoRecord, now = Date.now()): string[] {
  const holds: string[] = []
  const forThese = (sha: unknown) => typeof sha === 'string' && SHA.test(p.sha256) && sha === p.sha256
  const people = p.people as Partial<PhotoRecord['people']> | undefined
  if (people?.status === 'redacted')
    holds.push(`${p.file}: a redacted (blurred) person is still visible; permanent hold until replaced by a person-free crop or photo`)
  else if (people?.status !== 'none' || people.residual !== null || !forThese(people.checkedSha256))
    holds.push(`${p.file}: people check not passed for these bytes (needs status none, residual null, matching sha256)`)
  const perm = p.permission as Partial<PhotoRecord['permission']> | undefined
  if (perm?.status !== 'granted' || !perm.ref?.trim() || !forThese(perm.sha256))
    holds.push(`${p.file}: contributor permission not recorded for these bytes`)
  const area = p.area as Partial<PhotoRecord['area']> | undefined
  const areaOk =
    p.category === 'entrance'
      ? area?.status === 'not_applicable'
      : p.category === 'interior' && area?.status === 'cleared' && validEvidence(area.evidence, now) && forThese(area.sha256)
  if (!areaOk) holds.push(`${p.file}: area clearance pending (dated on-site confirmation it is not a women's area, for these bytes)`)
  return holds
}

/** Release holds still open, derived from the record and the bundled assets. Empty = releasable. */
export function releaseHolds(g: GuideRecord, assets: AssetMap = BUNDLED_ASSETS, now = Date.now()): string[] {
  const holds: string[] = []
  const missing = g.routes.filter((r) => r.status === 'verified' && !validEvidence(r.photoEvidence, now))
  if (missing.length)
    holds.push(
      `G1: dated on-site photo evidence missing for ${missing.length} route(s): ${missing.map((r) => `${r.from} ${r.mode}`).join(', ')}`,
    )
  const checks: [keyof GuideRecord['siteChecks'], string][] = [
    ['blueZoneSignage', 'Blue Zone signage from the entrances and MRT tunnel'],
    ['arrivalWallDoor', 'arrival wall and door position'],
    ['entranceAccess', "entrance access for men and women (no photos of women's areas)"],
    ['hours', 'opening hours'],
  ]
  for (const [key, label] of checks)
    if (!validEvidence(g.siteChecks[key], now)) holds.push(`G1: dated on-site check missing: ${label}`)
  if (g.photos.length !== REQUIRED_PHOTOS)
    holds.push(`Photos: ${REQUIRED_PHOTOS} required, ${g.photos.length} mapped`)
  if (g.photos[0]?.category !== 'entrance') holds.push('Photos: the first photo must be the entrance')
  if (new Set(g.photos.map((p) => p.file)).size !== g.photos.length) holds.push('Photos: duplicate file')
  for (const p of g.photos) {
    const data = assets[g.folder]?.[p.file]
    const bytes = webpBytes(data)
    const size = bytes && webpSize(bytes)
    if (!size) holds.push(`${p.file}: bundled asset missing or not a WebP`)
    else {
      if (size.width !== p.width || size.height !== p.height)
        holds.push(`${p.file}: declared ${p.width}x${p.height}, asset is ${size.width}x${size.height}`)
      // Same-size substitution: the bytes must be exactly the ones every clearance names.
      if (assetSha256(data) !== p.sha256) holds.push(`${p.file}: bundled bytes do not match the manifest sha256`)
    }
    holds.push(...photoHolds(p, now))
  }
  if (!g.photos.some((p) => p.file === g.og.file)) holds.push('Share image: not one of the photos')
  return holds
}

// ------------------------------------------------------------------------------------- gate

/** Slugs listed in the Worker var. Absent or empty = none. */
export function allowlistedSlugs(value: string | undefined): Set<string> {
  return new Set(
    (value ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  )
}

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]'])
/** Local QA preview: only a build flagged `VITE_JM075_LOCAL_PREVIEW=1`, only on a loopback host. */
export function localPreview(requestUrl: string, flag: string | undefined): boolean {
  if (flag !== '1') return false
  try {
    return LOOPBACK.has(new URL(requestUrl).hostname)
  } catch {
    return false
  }
}
/** The build-time preview flag (undefined in every normal build). */
export const previewFlag = (): string | undefined =>
  import.meta.env.VITE_JM075_LOCAL_PREVIEW as string | undefined

export type GateResult = { record: GuideRecord; mode: 'preview' | 'release'; holds: string[] } | null

/** Release when allowlisted with no holds; preview when allowlisted, holds open and local preview. */
export function gate(
  g: GuideRecord,
  allowlist: string | undefined,
  preview: boolean,
  assets: AssetMap = BUNDLED_ASSETS,
  now = Date.now(),
): GateResult {
  if (!allowlistedSlugs(allowlist).has(g.slug)) return null
  const holds = releaseHolds(g, assets, now)
  if (!holds.length) return { record: g, mode: 'release', holds }
  return preview ? { record: g, mode: 'preview', holds } : null
}

const dayMonthYear = new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })
const fmt = (d: string) => dayMonthYear.format(new Date(`${d}T00:00:00Z`))
const span = (dates: string[]) => {
  const s = [...new Set(dates)].sort()
  return s.length === 1 ? fmt(s[0]) : `${fmt(s[0])} to ${fmt(s[s.length - 1])}`
}
/**
 * Trust line for the routes. Keeps three facts apart and never guesses: when the confirmation
 * was recorded (`recordedAt`), when someone visited (`visitedAt`, if known), and when the dated
 * on-site route photos were taken (`photoEvidence.capturedAt`, a range when they differ).
 */
export function confirmationLabel(routes: RouteRecord[], now = Date.now()): string | null {
  if (!routes.length) return null // zero case: no claim at all
  const modes = new Set(routes.map((r) => r.mode))
  const what =
    modes.has('lift') && modes.has('escalator') ? 'Lift and escalator routes' : modes.has('lift') ? 'Lift routes' : 'Escalator routes'
  const n = routes.length
  const cover = (k: number) => (k < n ? ` (${k} of ${n} routes)` : '')
  const dated = (pick: (r: RouteRecord) => unknown) => routes.map(pick).filter((d): d is string => validPastDate(d, now))
  const parts = [`${what} confirmed on site`]
  const recorded = dated((r) => r.source.recordedAt)
  parts.push(recorded.length ? `recorded ${span(recorded)}${cover(recorded.length)}` : 'recording date not recorded')
  const visited = dated((r) => r.source.visitedAt)
  parts.push(visited.length ? `visited ${span(visited)}${cover(visited.length)}` : 'visit date not recorded')
  const shots = dated((r) => (validEvidence(r.photoEvidence, now) ? r.photoEvidence!.capturedAt : null))
  parts.push(shots.length ? `route photos taken ${span(shots)}${cover(shots.length)}` : 'no dated route photos yet')
  return parts.join(' · ')
}

const photoSrc = (g: GuideRecord, file: string) => `/visual-directions/${g.folder}/${file}`

/**
 * The public DTO: no evidence, approvals, permissions or (in release) holds. Photos whose bytes
 * are not bundled are left out (never a placeholder); in release none can be missing.
 */
export function toView(r: NonNullable<GateResult>, now = Date.now(), assets: AssetMap = BUNDLED_ASSETS): GuideView {
  const g = r.record
  const routes = g.routes.filter((x) => x.status === 'verified' && isOnsite(x.source))
  const og = g.photos.find((p) => p.file === g.og.file)
  return {
    slug: g.slug,
    mode: r.mode,
    answer: g.answer,
    description: g.description,
    destination: g.destination,
    zone: g.zone,
    unsure: g.unsure,
    arrivalText: g.arrival.text,
    confirmation: confirmationLabel(routes, now),
    routes: routes.map(({ from, mode, landmark }) => ({ from, mode, landmark })),
    photos: g.photos
      .filter((p) => assetSha256(assets[g.folder]?.[p.file]) !== null)
      .map((p) => ({
        src: photoSrc(g, p.file),
        width: p.width,
        height: p.height,
        caption: p.caption,
        alt: p.alt,
        held: r.mode === 'preview' && photoHolds(p, now).length > 0,
      })),
    roomLabel: g.roomLabel,
    esolatZone: g.esolatZone,
    esolatZoneName: g.esolatZoneName,
    og: r.mode === 'release' && og ? { src: photoSrc(g, og.file), width: og.width, height: og.height, alt: g.og.alt } : null,
    holds: r.mode === 'preview' ? r.holds : [],
  }
}

/** The guide view for this page when the gate is open (REQ-40, INV-7). */
export function guideViewFor(
  slug: string,
  allowlist: string | undefined,
  preview: boolean,
  registry: Registry = GUIDE_RECORDS,
  assets: AssetMap = BUNDLED_ASSETS,
  now = Date.now(),
): GuideView | null {
  if (!Object.prototype.hasOwnProperty.call(registry, slug)) return null
  const r = gate(registry[slug], allowlist, preview, assets, now)
  return r ? toView(r, now, assets) : null
}
