// Shared JM-075 test fixtures. Synthetic data only: the "cleared" record is a TEST FIXTURE whose
// approvals and evidence are fabricated for tests and never registered in the guide registry.
// The photo bytes are synthetic too (tiny WebP headers, not photos), so the suite never needs the
// private build inputs and gives the same result with or without them.
import { facilityCatalogue, page as basePage, publicFacilities, venue } from './masjid-fixture'
import type { PrayerRoom, PublicMasjidPage } from './masjid-types'
import { GUIDE_RECORDS, MYTOWN_RECORD, guideViewFor, type Evidence, type GuideRecord } from './visual-directions.server'
import { sha256Hex, type AssetMap } from './visual-directions-assets.server'

export const SLUG = MYTOWN_RECORD.slug
export const RAW = (id: string) => `https://imagedelivery.net/AbCdEfGh123/${id}/public`
const room: PrayerRoom = {
  audience: 'all', floorLabel: 'Level 5', floorOrder: 6, zone: 'MyTOWN, Blue Zone',
  landmark: 'Blue Zone lift or escalator up to Level 5', directions: 'Use the Blue Zone lift.',
  hasWudhu: true, accessNotes: null, verified: true, verifiedAt: '2026-11-05', confirmedBy: 'venue',
  photos: [{ url: RAW('room-photo'), width: 800, height: 600 }],
}
/** MyTOWN-shaped payload with raw listing, room and facility photos that must never leak. */
export const mytown: PublicMasjidPage = {
  ...basePage,
  masjid: {
    ...basePage.masjid, id: 'surau-mall-046', slug: SLUG, name: 'Surau MyTOWN Shopping Centre',
    districtName: 'KUALA LUMPUR', stateName: 'Wilayah Persekutuan Kuala Lumpur', lat: 3.134801, lng: 101.722509, type: 'mini surau',
  },
  indexable: true,
  photos: [{ url: RAW('person-hero') }, { url: RAW('congregation') }],
  venue: { ...venue, slug: 'ikea-cheras-mytown', name: 'IKEA Cheras & MyTOWN', openingHours: '10:00–22:00 daily' },
  rooms: [room],
  facilities: [{ ...publicFacilities[0], photos: [{ id: 'f1', url: RAW('facility-proof'), createdAt: '2026-11-15T00:00:00Z' }] }],
}
export const pageCatalogue = facilityCatalogue.map(({ code, label, shortDescription, definition, group, sortOrder }) => ({
  code, label, shortDescription, definition, group, sortOrder,
}))

const ev: Evidence = { ref: 'TEST FIXTURE (synthetic)', capturedAt: '2020-01-01' }

/** TEST-ONLY synthetic WebP: a 30-byte VP8L header declaring `width`x`height`; not a photo of anything. */
export function syntheticWebp(width: number, height: number): Uint8Array<ArrayBuffer> {
  const b = new Uint8Array(new ArrayBuffer(30))
  const ascii = (o: number, s: string) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)))
  const u32 = (o: number, v: number) => [0, 1, 2, 3].forEach((i) => (b[o + i] = (v >>> (8 * i)) & 0xff))
  ascii(0, 'RIFF'); u32(4, 22); ascii(8, 'WEBP'); ascii(12, 'VP8L'); u32(16, 9)
  b[20] = 0x2f
  u32(21, (width - 1) | ((height - 1) << 14))
  return b
}
const dataUrl = (b: Uint8Array) => `data:image/webp;base64,${Buffer.from(b).toString('base64')}`
/** Synthetic stand-ins under the record's file names and declared sizes (tests only). */
export const SYNTHETIC_FILES = MYTOWN_RECORD.photos.map((p) => ({ file: p.file, bytes: syntheticWebp(p.width, p.height) }))
export const TEST_ASSETS: AssetMap = { mytown: Object.fromEntries(SYNTHETIC_FILES.map((s) => [s.file, dataUrl(s.bytes)])) }

/**
 * Every hold cleared with synthetic, test-only evidence bound to the synthetic bytes' sha256.
 * Never registered; release tests pass it explicitly together with TEST_ASSETS.
 */
export const clearedRecord: GuideRecord = {
  ...MYTOWN_RECORD,
  routes: MYTOWN_RECORD.routes.map((r) => ({ ...r, photoEvidence: ev })),
  siteChecks: { blueZoneSignage: ev, arrivalWallDoor: ev, entranceAccess: ev, hours: ev },
  photos: MYTOWN_RECORD.photos.map((real, i) => {
    const sha256 = sha256Hex(SYNTHETIC_FILES[i].bytes)
    return {
      ...real,
      sha256,
      people: { status: 'none' as const, residual: null, checkedSha256: sha256 },
      permission: { status: 'granted' as const, ref: 'TEST FIXTURE (synthetic)', sha256 },
      area:
        real.category === 'interior'
          ? { status: 'cleared' as const, evidence: ev, sha256 }
          : { status: 'not_applicable' as const, evidence: null, sha256: null },
    }
  }),
}
/** Local-preview view of the real record over the synthetic assets (every hold open). */
export const PREVIEW = guideViewFor(SLUG, SLUG, true, GUIDE_RECORDS, TEST_ASSETS)!
export const RELEASE = guideViewFor(SLUG, SLUG, false, { [SLUG]: clearedRecord }, TEST_ASSETS)!
