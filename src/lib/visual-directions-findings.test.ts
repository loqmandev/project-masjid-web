// @vitest-environment jsdom
// JM-075 review and QA findings (F, P, Q, S, T and QA-F series) as regression tests.
// Photo bytes here are synthetic (see visual-directions-fixture.ts); the private build inputs are
// only checked, when present, by the "private build inputs" block.
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isEntry, needlesFrom, scan } from '../../scripts/jm075-client-scan.ts'
import { pathToFileURL } from 'node:url'
import { symlinkSync } from 'node:fs'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => ({ inputValidator: () => ({ handler: (fn: unknown) => fn }) }),
}))
let requestUrl = 'https://jejakmasjid.my/masjid/x'
vi.mock('@tanstack/react-start/server', () => ({
  setResponseHeader: vi.fn(),
  getRequestUrl: () => new URL(requestUrl),
}))
let allowlist: string | undefined
let ajkFlag = 'false'
vi.mock('./worker-env', () => ({
  getWorkerEnv: async () => ({ MASJID_AJK_ENABLED: ajkFlag, VISUAL_DIRECTIONS_VENUES: allowlist }),
}))
vi.mock('./jm-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./jm-api')>()),
  getMasjidPage: vi.fn(),
  getFacilityCatalogue: vi.fn(),
  getPrayerTimes: vi.fn(),
}))

import { MasjidPage } from '@/components/MasjidPages'
import { GuideGallery } from '@/components/masjid/VisualDirections'
import { getFacilityCatalogue, getMasjidPage, getPrayerTimes } from './jm-api'
import { loadMasjid } from './masjid-server'
import { masjidSeo } from './masjid-seo'
import { mosqueJsonLd } from './jsonld'
import { facilityTrustLine } from './masjid-facilities'
import { facilityCatalogue, program, publicFacilities } from './masjid-fixture'
import type { PublicMasjidPage } from './masjid-types'
import { ESOLAT_URL, prayersForToday, withoutRawPhotos } from './visual-directions'
import * as srv from './visual-directions.server'
import { BUNDLED_ASSETS, assetMapFrom } from './visual-directions-assets.server'
import { serveGuidePhoto } from './visual-directions-photos.server'
import { PREVIEW, RAW, RELEASE, SLUG, SYNTHETIC_FILES, TEST_ASSETS, clearedRecord, mytown, pageCatalogue } from './visual-directions-fixture'

const R = srv.MYTOWN_RECORD
const REG = { [SLUG]: clearedRecord }
const REAL = srv.GUIDE_RECORDS
const holds = (g = R) => srv.releaseHolds(g, TEST_ASSETS).join('\n')
const STAND_IN = clearedRecord.photos[1].file // slot 2, served from synthetic bytes in tests
const PRIVATE_DIR = 'private-media/visual-directions/mytown'
const HAS_PRIVATE_MEDIA = existsSync(PRIVATE_DIR)
const markup = (props: Partial<Parameters<typeof MasjidPage>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(MasjidPage, {
      page: withoutRawPhotos(mytown), prayers: null, ajk: false, mapKey: null, reviews: null,
      facilityCatalogue: pageCatalogue, guide: PREVIEW, ...props,
    }),
  )
const dom = (html: string) => {
  const doc = document.implementation.createHTMLDocument()
  doc.body.innerHTML = html
  return doc
}
const meta = (s: ReturnType<typeof masjidSeo>, key: string) =>
  s.meta.find((m) => m.name === key || m.property === key)?.content
const req = (file: string, method = 'GET', host = 'jejakmasjid.my', headers: Record<string, string> = {}) =>
  new Request(`https://${host}/visual-directions/mytown/${file}`, { method, headers })
const LOOP = '127.0.0.1:8792'

afterEach(() => {
  cleanup()
  vi.unstubAllEnvs()
  requestUrl = 'https://jejakmasjid.my/masjid/x'
})

describe('F1/P4 photos are Worker-gated, never static; preview and release differ', () => {
  it('no guide photo lives under public/', () => {
    expect(existsSync('public/visual-directions')).toBe(false)
  })
  it('gate closed (var unset, or holds open without preview): 404, no-store, empty body', async () => {
    for (const env of [{}, { VISUAL_DIRECTIONS_VENUES: SLUG }])
      for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'PROPFIND', 'MKCOL', 'LOCK', 'PURGE', 'QUERY']) { // TRACE: undici refuses to build it; covered on the built Worker
        const r = await serveGuidePhoto(req('01-entrance-sign.webp', method), env, undefined)
        expect(r.status).toBe(404)
        expect(r.headers.get('cache-control')).toBe('no-store')
        expect((await r.arrayBuffer()).byteLength).toBe(0)
      }
  })
  it('QA-F2 gate open: non-read methods get an empty 405 with Allow: GET, HEAD; unmapped files stay 404', async () => {
    // QA-F2b: the route registers ANY (TanStack Start: handlers[method] ?? handlers.ANY), so no
    // verb can fall through to the HTML shell; GET and HEAD stay explicit.
    const route = readFileSync('src/routes/visual-directions.$folder.$file.ts', 'utf8')
    expect(route).toMatch(/GET: handle,\s*HEAD: handle,\s*ANY: handle,/)
    const env = { VISUAL_DIRECTIONS_VENUES: SLUG }
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'PROPFIND', 'MKCOL', 'LOCK', 'PURGE', 'QUERY']) { // TRACE: undici refuses to build it; covered on the built Worker
      for (const [r] of [
        [await serveGuidePhoto(req(STAND_IN, method, LOOP), env, '1', REAL, TEST_ASSETS)], // preview
        [await serveGuidePhoto(req(STAND_IN, method), env, undefined, REG, TEST_ASSETS)], // release
      ]) {
        expect(r.status, method).toBe(405)
        expect(r.headers.get('allow')).toBe('GET, HEAD')
        expect(r.headers.get('cache-control')).toBe('no-store')
        expect((await r.arrayBuffer()).byteLength).toBe(0)
      }
      expect((await serveGuidePhoto(req('nope.webp', method, LOOP), env, '1', REAL, TEST_ASSETS)).status).toBe(404)
    }
  })
  it('local preview (loopback + flag): all seven incl. 02, private no-store noindex, HEAD empty', async () => {
    const env = { VISUAL_DIRECTIONS_VENUES: SLUG }
    for (const p of R.photos) {
      const get = await serveGuidePhoto(req(p.file, 'GET', LOOP), env, '1', REAL, TEST_ASSETS)
      expect(get.status).toBe(200)
      expect(get.headers.get('cache-control')).toBe('private, no-store')
      expect(get.headers.get('x-robots-tag')).toBe('noindex, nofollow')
      expect(new TextDecoder().decode(new Uint8Array(await get.arrayBuffer()).subarray(0, 4))).toBe('RIFF')
    }
    const head = await serveGuidePhoto(req(STAND_IN, 'HEAD', LOOP), env, '1', REAL, TEST_ASSETS)
    expect(head.status).toBe(200)
    expect((await head.arrayBuffer()).byteLength).toBe(0)
    expect((await serveGuidePhoto(req('01-entrance-sign.webp', 'GET', 'jejakmasjid.my'), env, '1', REAL, TEST_ASSETS)).status).toBe(404)
    for (const f of ['../x.webp', 'nope.webp']) expect((await serveGuidePhoto(req(f, 'GET', LOOP), env, '1', REAL, TEST_ASSETS)).status).toBe(404)
  })
  it('release (synthetic cleared fixture): slot-2 photo served public, must-revalidate, ETag, 304, indexable', async () => {
    const env = { VISUAL_DIRECTIONS_VENUES: SLUG }
    const get = await serveGuidePhoto(req(STAND_IN), env, undefined, REG, TEST_ASSETS)
    expect(get.status).toBe(200)
    expect(get.headers.get('cache-control')).toBe('public, max-age=0, must-revalidate')
    expect(get.headers.get('x-robots-tag')).toBeNull()
    const etag = get.headers.get('etag')!
    expect(etag).toMatch(/^"[0-9a-f]{24}"$/)
    const head = await serveGuidePhoto(req(STAND_IN, 'HEAD'), env, undefined, REG, TEST_ASSETS)
    expect(head.status).toBe(200)
    expect(head.headers.get('content-length')).toBe(get.headers.get('content-length'))
    expect((await head.arrayBuffer()).byteLength).toBe(0)
    const again = await serveGuidePhoto(req(STAND_IN, 'GET', 'jejakmasjid.my', { 'If-None-Match': etag }), env, undefined, REG, TEST_ASSETS)
    expect(again.status).toBe(304)
    // Revalidation after the gate closes (var removed) gets a 404.
    expect((await serveGuidePhoto(req(STAND_IN, 'GET', 'jejakmasjid.my', { 'If-None-Match': etag }), {}, undefined, REG, TEST_ASSETS)).status).toBe(404)
    // The retired blurred file is not mapped: 404 even with the gate open.
    expect((await serveGuidePhoto(req('02-entrance-wide.webp'), env, undefined, REG, TEST_ASSETS)).status).toBe(404)
  })
  it('release with a missing asset: hold opens, so the gate closes and every photo 404s', async () => {
    const assets = { mytown: { ...TEST_ASSETS.mytown } }
    delete assets.mytown[STAND_IN]
    expect(srv.releaseHolds(clearedRecord, assets).join('\n')).toMatch(/02-entrance-door\.webp: bundled asset missing/)
    for (const f of ['01-entrance-sign.webp', STAND_IN])
      expect((await serveGuidePhoto(req(f), { VISUAL_DIRECTIONS_VENUES: SLUG }, undefined, REG, assets)).status).toBe(404)
  })
  it('same-size byte substitution (S3): manifest sha256 mismatch reopens the hold and closes the gate', async () => {
    const b = Buffer.from(TEST_ASSETS.mytown['01-entrance-sign.webp'].split(',')[1], 'base64')
    b[b.length - 1] ^= 0xff // same length, same header, different bytes
    const assets = { mytown: { ...TEST_ASSETS.mytown, '01-entrance-sign.webp': `data:image/webp;base64,${b.toString('base64')}` } }
    const h = srv.releaseHolds(clearedRecord, assets).join('\n')
    expect(h).toMatch(/01-entrance-sign\.webp: bundled bytes do not match the manifest sha256/)
    expect(h).not.toMatch(/declared \d+x\d+/) // same size: only the hash catches it
    expect((await serveGuidePhoto(req('01-entrance-sign.webp'), { VISUAL_DIRECTIONS_VENUES: SLUG }, undefined, REG, assets)).status).toBe(404)
  })
})

describe('PUB private build inputs: photos are never repository files; missing media holds and is never shown', () => {
  it('no guide photo is tracked under src/ or public/; the private input directory is git-ignored', () => {
    expect(existsSync('src/assets/visual-directions')).toBe(false)
    expect(readFileSync('.gitignore', 'utf8')).toMatch(/^\/private-media\/$/m)
    const git = spawnSync('git', ['ls-files', '--', '*.webp'], { encoding: 'utf8' })
    expect(git.status).toBe(0)
    expect(git.stdout.split('\n').filter((f) => /visual-directions|private-media/.test(f))).toEqual([])
  })
  it('assetMapFrom maps the build-time glob to { folder: { file } } and ignores anything else', () => {
    expect(
      assetMapFrom({
        '/private-media/visual-directions/mytown/01-entrance-sign.webp': 'data:a',
        '/private-media/visual-directions/other/x.webp': 'data:b',
        '/private-media/elsewhere.webp': 'data:c',
      }),
    ).toEqual({ mytown: { '01-entrance-sign.webp': 'data:a' }, other: { 'x.webp': 'data:b' } })
    expect(assetMapFrom({})).toEqual({})
  })
  it('clean checkout (no media): all seven are holds, the preview shows no photo or placeholder, every photo 404s', async () => {
    const h = srv.releaseHolds(R, {}).join('\n')
    for (const p of R.photos) expect(h).toContain(`${p.file}: bundled asset missing or not a WebP`)
    expect(srv.guideViewFor(SLUG, SLUG, false, REAL, {})).toBeNull()
    expect(srv.guideViewFor(SLUG, SLUG, false, REG, {})).toBeNull() // even fully "cleared" records
    const view = srv.guideViewFor(SLUG, SLUG, true, REAL, {})!
    expect(view.photos).toEqual([])
    const doc = dom(markup({ guide: view }))
    expect(doc.querySelectorAll('img[src*="visual-directions"]')).toHaveLength(0)
    expect(doc.body.innerHTML).not.toMatch(/vd-strip|Enlarge photo/)
    const env = { VISUAL_DIRECTIONS_VENUES: SLUG }
    for (const p of R.photos) expect((await serveGuidePhoto(req(p.file, 'GET', LOOP), env, '1', REAL, {})).status).toBe(404)
  })
  it('partial media: only present photos are shown in the preview; the missing one is a hold, not a placeholder', () => {
    const assets = { mytown: { ...TEST_ASSETS.mytown } }
    delete assets.mytown['05-interior-exit-sign.webp']
    const view = srv.guideViewFor(SLUG, SLUG, true, REAL, assets)!
    expect(view.photos.map((p) => p.src)).toEqual(R.photos.filter((p) => !p.file.startsWith('05')).map((p) => `/visual-directions/mytown/${p.file}`))
    expect(view.holds.join('\n')).toMatch(/05-interior-exit-sign\.webp: bundled asset missing/)
    expect(srv.guideViewFor(SLUG, SLUG, false, REG, assets)).toBeNull()
  })
  it.runIf(HAS_PRIVATE_MEDIA)('private media present: exactly the seven mapped files, each matching its manifest sha256 (node:crypto)', () => {
    expect(Object.keys(BUNDLED_ASSETS.mytown ?? {}).sort()).toEqual(R.photos.map((p) => p.file).sort())
    for (const p of R.photos)
      expect(createHash('sha256').update(readFileSync(`${PRIVATE_DIR}/${p.file}`)).digest('hex'), p.file).toBe(p.sha256)
    const h = srv.releaseHolds(R).join('\n')
    expect(h).not.toMatch(/bundled asset missing|declared \d+x\d+|manifest sha256/)
    expect(srv.guideViewFor(SLUG, SLUG, true)!.photos).toHaveLength(7)
  })
  it.runIf(!HAS_PRIVATE_MEDIA)('no private media in this checkout: nothing is bundled', () => {
    expect(BUNDLED_ASSETS).toEqual({})
  })
})

describe('P1/Q4/S1/S2 privacy rule: only explicit person-free bytes release; no approval path', () => {
  const door = R.photos[1]
  it('slot 2 is the person-free door crop: people check passed for its literal bytes, permission still pending', () => {
    expect(door).toMatchObject({ file: '02-entrance-door.webp', width: 284, height: 355, category: 'entrance' })
    expect(door.people).toEqual({ status: 'none', residual: null, checkedSha256: door.sha256 })
    expect(door.permission).toEqual({ status: 'pending', ref: null, sha256: null })
    const h = srv.photoHolds(door).join('\n')
    expect(h).not.toMatch(/people check|person is still visible/)
    expect(h).toMatch(/02-entrance-door\.webp: contributor permission not recorded/)
    expect(R.photos.map((p) => p.file)).not.toContain('02-entrance-wide.webp')
  })
  it('a redacted (blurred) person is a permanent hold that no clearance or extra "approval" key can lift', () => {
    const ok = clearedRecord.photos[1]
    const blurred = {
      ...ok,
      // Extra keys (e.g. an "approval" someone adds later) are ignored by the rule.
      people: { status: 'redacted', residual: 'silhouette', checkedSha256: ok.sha256, approval: { by: 'Owner', ref: 'x' } } as unknown as typeof ok.people,
    }
    expect(srv.photoHolds(blurred).join()).toMatch(/person is still visible; permanent hold/)
    const withBlurred = { ...clearedRecord, photos: clearedRecord.photos.map((x, i) => (i === 1 ? blurred : x)) }
    expect(srv.gate(withBlurred, SLUG, false, TEST_ASSETS)).toBeNull()
  })
  it('missing or contradictory people states fail closed', () => {
    const ok = clearedRecord.photos[0]
    expect(srv.photoHolds(ok)).toEqual([])
    const bad: unknown[] = [
      { status: 'none', residual: 'silhouette', checkedSha256: ok.sha256 }, // contradictory
      { status: 'none', residual: 'person', checkedSha256: ok.sha256 },
      { status: 'none', checkedSha256: ok.sha256 }, // residual missing
      { status: 'none', residual: undefined, checkedSha256: ok.sha256 },
      { status: 'none', residual: null, checkedSha256: null }, // not bound to bytes
      { status: 'none', residual: null, checkedSha256: R.photos[2].sha256 }, // other bytes
      { status: 'pending', residual: null, checkedSha256: ok.sha256 },
      { status: 'unknown', residual: null, checkedSha256: ok.sha256 },
      {},
      undefined,
    ]
    for (const people of bad)
      expect(srv.photoHolds({ ...ok, people } as typeof ok).join(), JSON.stringify(people)).toMatch(/people check not passed|permanent hold/)
  })
  it('permission and area clearances must name the exact manifest bytes', () => {
    const interior = clearedRecord.photos[2]
    expect(srv.photoHolds(interior)).toEqual([])
    expect(srv.photoHolds({ ...interior, permission: { ...interior.permission, sha256: null } }).join()).toMatch(/permission not recorded for these bytes/)
    expect(srv.photoHolds({ ...interior, permission: { ...interior.permission, sha256: R.photos[3].sha256 } }).join()).toMatch(/permission/)
    expect(srv.photoHolds({ ...interior, area: { ...interior.area, sha256: R.photos[3].sha256 } }).join()).toMatch(/area clearance pending/)
    // An interior can never be "not applicable"; an entrance can never be "cleared" instead.
    expect(srv.photoHolds({ ...interior, area: { status: 'not_applicable', evidence: null, sha256: null } }).join()).toMatch(/area clearance pending/)
    const entrance = clearedRecord.photos[0]
    expect(srv.photoHolds({ ...entrance, area: { status: 'cleared', evidence: null, sha256: entrance.sha256 } }).join()).toMatch(/area clearance pending/)
  })
  it('the cleared fixture binds every clearance to synthetic bytes, never to a real photo hash', () => {
    for (const [i, p] of clearedRecord.photos.entries()) {
      expect(p.sha256).not.toBe(R.photos[i].sha256)
      expect(srv.photoHolds(p)).toEqual([])
    }
  })
  it('T1 the helper never derives a people check: omitted people record is held', () => {
    const p = srv.photo('x.webp', 'a'.repeat(64), 10, 10, { category: 'entrance', caption: 'c', alt: 'a' })
    expect(p.people).toEqual({ status: 'pending', residual: null, checkedSha256: null })
    expect(srv.photoHolds(p).join()).toMatch(/people check not passed/)
  })
  it('T1 a manifest rehash leaves the old literal people check stale (held)', () => {
    const real = R.photos[0]
    const rehashed = { ...real, sha256: 'b'.repeat(64) } // new bytes, people check still names the old ones
    expect(rehashed.people.checkedSha256).toBe(real.sha256)
    expect(srv.photoHolds(rehashed).join()).toMatch(/people check not passed/)
    const viaHelper = srv.photo(real.file, 'b'.repeat(64), real.width, real.height, { category: real.category, caption: real.caption, alt: real.alt })
    expect(srv.photoHolds(viaHelper).join()).toMatch(/people check not passed/)
  })
  it('T1 every passed people check in the record is a literal sha256 written in the source', () => {
    const src = readFileSync('src/lib/visual-directions.server.ts', 'utf8')
    for (const p of R.photos.filter((x) => x.people.status === 'none'))
      expect(src, p.file).toContain(`noPersonSeen('${p.people.checkedSha256}')`)
    expect(src).not.toMatch(/checkedSha256: sha256\b/)
  })
})

describe('Q2 route trust line keeps confirmation, visits and dated route photos apart', () => {
  const routes = R.routes
  const now = Date.parse('2026-12-23T12:00:00+08:00')
  it('real record: recorded date, no guessed visit, no route photos yet', () => {
    expect(srv.confirmationLabel(routes, now)).toBe(
      'Lift and escalator routes confirmed on site · recorded 22 Dec 2026 · visit date not recorded · no dated route photos yet',
    )
    expect(PREVIEW.confirmation).toMatch(/visit date not recorded · no dated route photos yet$/)
  })
  it('dated G1 evidence is shown as the capture range, with partial coverage counted', () => {
    const dated = routes.map((r, i) => ({ ...r, photoEvidence: { ref: 'synthetic', capturedAt: i < 4 ? '2026-12-01' : '2026-12-03' } }))
    expect(srv.confirmationLabel(dated, now)).toBe(
      'Lift and escalator routes confirmed on site · recorded 22 Dec 2026 · visit date not recorded · route photos taken 1 Dec 2026 to 3 Dec 2026',
    )
    const partial = routes.map((r, i) => (i === 0 ? { ...r, photoEvidence: { ref: 'synthetic', capturedAt: '2026-12-01' } } : r))
    expect(srv.confirmationLabel(partial, now)).toMatch(/route photos taken 1 Dec 2026 \(1 of 8 routes\)$/)
    const visited = routes.map((r) => ({ ...r, source: { ...r.source, visitedAt: '2026-12-01' } }))
    expect(srv.confirmationLabel(visited, now)).toMatch(/· visited 1 Dec 2026 ·/)
  })
  it('invalid or future dates are never shown', () => {
    const bad = routes.map((r) => ({ ...r, source: { ...r.source, visitedAt: '2999-01-01' }, photoEvidence: { ref: 'x', capturedAt: '2026-02-31' } }))
    expect(srv.confirmationLabel(bad, now)).toMatch(/visit date not recorded · no dated route photos yet$/)
  })
  it('the release fixture shows its (synthetic) capture date', () => {
    expect(RELEASE.confirmation).toMatch(/route photos taken 1 Jan 2020$/)
  })
  it('S4 claims only the modes present; zero routes make no claim', () => {
    const lift = routes.filter((r) => r.mode === 'lift')
    expect(srv.confirmationLabel(lift, now)).toBe(
      'Lift routes confirmed on site · recorded 22 Dec 2026 · visit date not recorded · no dated route photos yet',
    )
    expect(srv.confirmationLabel(routes.filter((r) => r.mode === 'escalator'), now)).toMatch(/^Escalator routes confirmed on site/)
    expect(srv.confirmationLabel([], now)).toBeNull()
    const none = srv.guideViewFor(SLUG, SLUG, true, { [SLUG]: { ...R, routes: [] } })!
    expect(none.confirmation).toBeNull()
    expect(markup({ guide: none })).not.toContain('confirmed on site')
  })
  it('S4 partial recordedAt and visitedAt carry coverage counts like photo dates; absent recorded is stated', () => {
    const partVisit = routes.map((r, i) => (i < 3 ? { ...r, source: { ...r.source, visitedAt: '2026-12-01' } } : r))
    expect(srv.confirmationLabel(partVisit, now)).toMatch(/· visited 1 Dec 2026 \(3 of 8 routes\) ·/)
    const partRecorded = routes.map((r, i) => (i < 5 ? r : { ...r, source: { ...r.source, recordedAt: 'unknown' } }))
    expect(srv.confirmationLabel(partRecorded, now)).toMatch(/· recorded 22 Dec 2026 \(5 of 8 routes\) ·/)
    const noRecorded = routes.map((r) => ({ ...r, source: { ...r.source, recordedAt: '' } }))
    expect(srv.confirmationLabel(noRecorded, now)).toMatch(/· recording date not recorded ·/)
  })
})

describe('P2/P3 seven photos, all mapped and validated, before any release', () => {
  it('the synthetic assets match every declared size (so size holds are real signals)', () => {
    expect(holds()).not.toMatch(/bundled asset missing|declared \d+x\d+/)
  })
  it('the synthetic cleared record releases with 7 photos, no holds', () => {
    expect(srv.releaseHolds(clearedRecord, TEST_ASSETS)).toEqual([])
    expect(RELEASE.mode).toBe('release')
    expect(RELEASE.photos).toHaveLength(7)
    expect(RELEASE.photos[1].src).toBe('/visual-directions/mytown/02-entrance-door.webp')
    expect(RELEASE.holds).toEqual([])
    expect(RELEASE.photos.every((p) => !p.held)).toBe(true)
  })
  it('six cleared photos never clear the release', () => {
    const six = { ...clearedRecord, photos: clearedRecord.photos.filter((p) => !p.file.startsWith('02')) }
    expect(holds(six)).toMatch(/Photos: 7 required, 6 mapped/)
    expect(srv.gate(six, SLUG, false, TEST_ASSETS)).toBeNull()
  })
  it('a declared size that does not match the asset is a hold', () => {
    const wrong = { ...clearedRecord, photos: clearedRecord.photos.map((p, i) => (i === 0 ? { ...p, width: 380 } : p)) }
    expect(holds(wrong)).toMatch(/01-entrance-sign\.webp: declared 380x516, asset is 387x516/)
  })
  it('the preview shows all seven with a held marker', () => {
    expect(PREVIEW.mode).toBe('preview')
    expect(PREVIEW.photos).toHaveLength(7)
    expect(PREVIEW.photos.every((p) => p.held)).toBe(true)
  })
})

describe('P5 G1 evidence covers routes, signage, arrival wall/door, entrance access and hours', () => {
  it('every missing check is a hold', () => {
    const h = holds()
    expect(h).toMatch(/G1: dated on-site photo evidence missing for 8 route\(s\)/)
    for (const w of [/Blue Zone signage/, /arrival wall and door position/, /entrance access for men and women/, /opening hours/])
      expect(h).toMatch(w)
  })
  it('evidence with a bad or future capture date, or no reference, fails closed', () => {
    for (const e of [
      { ref: 'x', capturedAt: '2026-13-40' },
      { ref: 'x', capturedAt: '2999-01-01' },
      { ref: '  ', capturedAt: '2020-01-01' },
      { ref: 'x', capturedAt: '22 Dec 2026' },
    ]) {
      const g = { ...clearedRecord, siteChecks: { ...clearedRecord.siteChecks, hours: e } }
      expect(holds(g)).toMatch(/G1: dated on-site check missing: opening hours/)
    }
  })
})

describe('P6/Q3 compiled client scan (scripts/jm075-client-scan.ts): needles, leaks, positive control', () => {
  // The real check runs on a build (`node scripts/jm075-client-scan.ts dist`); these tests prove the
  // scanner itself: needles come from the server record, planted leaks are caught, and a needle
  // missing from the server bundle fails the control instead of passing silently.
  const source = readFileSync('src/lib/visual-directions.server.ts', 'utf8')
  const tmp = mkdtempSync(join(tmpdir(), 'jm075-scan-'))
  // Synthetic media directory: the scanner is proven without any private input.
  const assetDir = join(tmp, 'media')
  mkdirSync(assetDir, { recursive: true })
  for (const s of SYNTHETIC_FILES) writeFileSync(join(assetDir, s.file), s.bytes)
  const needles = needlesFrom(source, assetDir)
  const put = (rel: string, data: string | Buffer) => {
    mkdirSync(join(tmp, rel, '..'), { recursive: true })
    writeFileSync(join(tmp, rel), data)
  }
  const serverText = needles.filter((n) => n.kind !== 'asset-sha256').map((n) => n.value).join('\n')
  afterAll(() => rmSync(tmp, { recursive: true, force: true }))
  it('derives every route landmark, all seven files, captions, hold markers and asset bytes', () => {
    const labels = (k: string) => needles.filter((n) => n.label === k).map((n) => n.value)
    expect(labels('route landmark')).toEqual(R.routes.map((r) => r.landmark))
    expect(labels('photo file')).toEqual(R.photos.map((p) => p.file))
    expect(labels('photo caption')).toEqual(R.photos.map((p) => p.caption))
    expect(needles.filter((n) => n.kind === 'asset-sha256')).toHaveLength(7)
    expect(needles.filter((n) => n.kind === 'asset-base64')).toHaveLength(7)
    // No media (clean checkout): text needles only.
    const textOnly = needlesFrom(source, join(tmp, 'no-media'))
    expect(textOnly.every((n) => n.kind === 'text')).toBe(true)
    expect(textOnly.length).toBe(needles.length - 14)
  })
  it('clean client + complete server bundle: no leaks, control satisfied', () => {
    put('clean/client/assets/main.js', 'console.log("hello")')
    put('clean/server/index.js', serverText)
    const r = scan(needles, join(tmp, 'clean/client'), join(tmp, 'clean/server'))
    expect(r).toMatchObject({ leaks: [], controlMissing: [] })
  })
  it('a leak through a loader/server-function chunk (masjid-server path) is caught, incl. inline bytes and copied files', () => {
    const b64 = needles.find((n) => n.kind === 'asset-base64' && n.label === '02-entrance-door.webp')!.value
    put('leak/client/assets/masjid-server-abc.js', `export const x = "${R.routes[7].landmark}"`)
    put('leak/client/assets/inline.js', `const d = "data:image/webp;base64,...${b64}..."`)
    put('leak/client/assets/copy.webp', readFileSync(`${assetDir}/02-entrance-door.webp`))
    put('leak/server/index.js', serverText)
    const extra = join(tmp, 'leak/page.html')
    writeFileSync(extra, '<p>person is still visible</p>')
    const r = scan(needles, join(tmp, 'leak/client'), join(tmp, 'leak/server'), [extra])
    const hit = (file: string) => r.leaks.filter((l) => l.file.endsWith(file)).length
    expect(hit('masjid-server-abc.js')).toBeGreaterThan(0)
    expect(hit('inline.js')).toBeGreaterThan(0)
    expect(hit('copy.webp')).toBeGreaterThan(0)
    expect(hit('page.html')).toBeGreaterThan(0)
  })
  it('needles absent from the server bundle fail the positive control', () => {
    put('stale/client/a.js', '')
    put('stale/server/index.js', 'nothing relevant')
    expect(scan(needles, join(tmp, 'stale/client'), join(tmp, 'stale/server')).controlMissing.length).toBe(
      needles.filter((n) => n.kind !== 'asset-sha256').length,
    )
  })
  it('S5 CLI exit codes: tool failures exit 2, a found needle exits 1, a clean scan exits 0', () => {
    const cli = (args: string[], cwd = process.cwd(), media = assetDir) =>
      spawnSync(process.execPath, [join(process.cwd(), 'scripts/jm075-client-scan.ts'), ...args], {
        cwd,
        encoding: 'utf8',
        env: { ...process.env, JM075_MEDIA_DIR: media },
      })
    const code = (args: string[], cwd?: string, media?: string) => cli(args, cwd, media).status
    // Disposable dist copies built from the needles themselves.
    put('cli-clean/client/assets/main.js', 'console.log(1)')
    put('cli-clean/server/index.js', serverText)
    put('cli-text/client/assets/main.js', `x="${R.routes[0].landmark}"`)
    put('cli-text/server/index.js', serverText)
    put('cli-asset/client/assets/img.webp', readFileSync(`${assetDir}/03-interior-mats.webp`)) // built-asset leak
    put('cli-asset/server/index.js', serverText)
    put('cli-empty/client/.keep', '')
    put('cli-empty/server/index.js', 'no needles')
    expect(code([join(tmp, 'cli-clean')])).toBe(0)
    expect(code([join(tmp, 'cli-text')])).toBe(1)
    expect(code([join(tmp, 'cli-asset')])).toBe(1)
    expect(code([join(tmp, 'cli-empty')])).toBe(2) // positive control fails
    expect(code([join(tmp, 'does-not-exist')])).toBe(2) // missing build
    expect(code([join(tmp, 'cli-clean')], tmp)).toBe(2) // wrong cwd: record source not found
    expect(code([join(tmp, 'cli-clean'), join(tmp, 'missing.html')])).toBe(2) // missing extra file
    // Clean checkout (no media): text needles only, still a real scan with a real exit code.
    put('cli-textonly/client/assets/main.js', 'console.log(1)')
    put('cli-textonly/server/index.js', needles.filter((n) => n.kind === 'text').map((n) => n.value).join('\n'))
    const noMedia = cli([join(tmp, 'cli-textonly')], undefined, join(tmp, 'no-media'))
    expect(noMedia.status).toBe(0)
    expect(JSON.parse(noMedia.stdout)).toMatchObject({ assetFiles: 0, leaks: [], controlMissing: [] })
    expect(code([join(tmp, 'cli-text')], undefined, join(tmp, 'no-media'))).toBe(1)
    // Media supplied but the build was made without it: the byte control fails (exit 2), not a pass.
    expect(code([join(tmp, 'cli-textonly')])).toBe(2)
  })
  it('T2 scanner entry is detected through a symlink in a directory with spaces: JSON output and real exit codes', () => {
    const dir = join(tmp, 'with space dir')
    mkdirSync(dir, { recursive: true })
    const link = join(dir, 'scan link.ts')
    symlinkSync(join(process.cwd(), 'scripts/jm075-client-scan.ts'), link)
    const run = (dist: string) =>
      spawnSync(process.execPath, [link, dist], { encoding: 'utf8', env: { ...process.env, JM075_MEDIA_DIR: assetDir } })
    const clean = run(join(tmp, 'cli-clean'))
    expect(clean.status).toBe(0)
    expect(JSON.parse(clean.stdout)).toMatchObject({ leaks: [], controlMissing: [] })
    const leak = run(join(tmp, 'cli-text'))
    expect(leak.status).toBe(1)
    expect(JSON.parse(leak.stdout).leaks.length).toBeGreaterThan(0)
    expect(run(join(tmp, 'nope')).status).toBe(2)
    // Unit: isEntry resolves both sides; a different file or no argv is not the entry.
    const script = join(process.cwd(), 'scripts/jm075-client-scan.ts')
    expect(isEntry(pathToFileURL(script).href, link)).toBe(true)
    expect(isEntry(pathToFileURL(script).href, join(process.cwd(), 'package.json'))).toBe(false)
    expect(isEntry(pathToFileURL(script).href, undefined)).toBe(false)
  })
  it('the release DTO carries no evidence, approvals, permissions or file names', () => {
    expect(JSON.stringify(RELEASE)).not.toMatch(/approval|permission|photoEvidence|siteChecks|capturedAt|checkedSha256|sha256|"file"|TEST FIXTURE/)
  })
})

describe('P8 AJK conflicts: precedence preserved, no raw leakage', () => {
  const claimed: PublicMasjidPage = {
    ...mytown,
    claimed: true,
    profile: {
      description: 'Committee text about the surau.', contactPhone: null, whatsappUrl: null, facilities: [],
      recurringClasses: [], coverUrl: 'https://bucket.jejakmasjid.my/cover.jpg', updatedAt: '2026-01-01T00:00:00Z',
    },
  }
  const page = withoutRawPhotos(claimed)
  it('AJK description keeps precedence over the guide description (existing rule)', () => {
    expect(meta(masjidSeo(page, true, RELEASE), 'description')).toBe('Committee text about the surau.')
  })
  it('the AJK cover never reaches HTML, og or JSON-LD on a guide page; the About section stays', () => {
    const html = renderToStaticMarkup(
      createElement(MasjidPage, { page, prayers: null, ajk: true, mapKey: null, reviews: null, facilityCatalogue: pageCatalogue, guide: RELEASE }),
    )
    expect(html).not.toMatch(/cover\.jpg|imagedelivery/)
    expect(html).toContain('Committee text about the surau.')
    for (const v of [PREVIEW, RELEASE]) expect(meta(masjidSeo(page, true, v), 'og:image')).not.toMatch(/cover\.jpg/)
    expect(JSON.stringify(mosqueJsonLd(page, true, pageCatalogue))).not.toMatch(/cover\.jpg|imagedelivery/)
  })
})

describe('Q1 program posters and sponsor logos are unreviewed images: omitted on guide pages only', () => {
  const POSTER = 'https://bucket.jejakmasjid.my/poster-q1.jpg'
  const LOGO = 'https://bucket.jejakmasjid.my/logo-q1.png'
  const card = { ...program, title: 'Kuliah Maghrib Q1', sponsorName: 'Sponsor Q1', posterUrl: POSTER, sponsorLogoUrl: LOGO }
  const withProgram: PublicMasjidPage = { ...mytown, claimed: true, upcomingPrograms: [card] }
  const render = (page: PublicMasjidPage, ajk: boolean, guide: typeof RELEASE | null) =>
    renderToStaticMarkup(
      createElement(MasjidPage, { page, prayers: null, ajk, mapKey: null, reviews: null, facilityCatalogue: pageCatalogue, guide }),
    )
  it('withoutRawPhotos nulls poster and logo but keeps every program field else', () => {
    const p = withoutRawPhotos(withProgram)
    expect(p.upcomingPrograms).toEqual([{ ...card, posterUrl: null, sponsorLogoUrl: null }])
  })
  for (const ajk of [true, false])
    it(`AJK ${ajk ? 'on' : 'off'}: loader data (hydration) and HTML of a guide page carry no poster or logo`, async () => {
      ajkFlag = String(ajk)
      allowlist = SLUG
      vi.stubEnv('VITE_JM075_LOCAL_PREVIEW', '1')
      requestUrl = `http://127.0.0.1:8792/masjid/${SLUG}`
      vi.mocked(getMasjidPage).mockResolvedValue({ status: 200, body: withProgram })
      vi.mocked(getFacilityCatalogue).mockResolvedValue({ status: 200, body: facilityCatalogue })
      vi.mocked(getPrayerTimes).mockResolvedValue({ status: 503, body: null })
      const r = (await loadMasjid({ data: { slug: SLUG } })) as Awaited<ReturnType<typeof loadMasjid>>
      ajkFlag = 'false'
      expect(r.guide?.mode).toBe('preview')
      expect(r.ajk).toBe(ajk)
      const data = JSON.stringify(r)
      expect(data).not.toMatch(/poster-q1|logo-q1/)
      expect(data).toContain('Kuliah Maghrib Q1')
      expect(data).toContain('Sponsor Q1')
      const html = render(r.page, r.ajk, r.guide)
      expect(html).not.toMatch(/poster-q1|logo-q1/)
      if (ajk) expect(html).toContain('Kuliah Maghrib Q1')
    })
  it('a page without a guide still shows the poster and logo (AJK on): no change outside the guide', () => {
    const html = render(withProgram, true, null)
    expect(html).toContain('poster-q1.jpg')
  })
})

describe('F6 interior photos make no audience claim', () => {
  it('03-07 are neutral interiors with area clearance pending', () => {
    const interiors = R.photos.filter((p) => /0[3-7]-/.test(p.file))
    expect(interiors).toHaveLength(5)
    for (const p of interiors) {
      expect(p.category).toBe('interior')
      expect(p.area.status).toBe('pending')
      expect(`${p.caption} ${p.alt}`).not.toMatch(/\bmen\b|women|prayer hall/i)
    }
    expect(holds()).toMatch(/area clearance pending/)
  })
})

describe('F7 holds enforced; only a loopback local build can preview', () => {
  it('setting the allowlist alone does not activate the template', () => {
    expect(srv.guideViewFor(SLUG, SLUG, false)).toBeNull()
    expect(srv.guideViewFor(SLUG, SLUG, true)?.mode).toBe('preview')
    expect(srv.guideViewFor(SLUG, undefined, true)).toBeNull()
    expect(srv.guideViewFor('constructor', 'constructor', true)).toBeNull()
  })
  it('preview needs the build flag AND a loopback host', () => {
    expect(srv.localPreview('http://127.0.0.1:8792/masjid/x', '1')).toBe(true)
    expect(srv.localPreview('http://localhost:8792/masjid/x', '1')).toBe(true)
    expect(srv.localPreview('http://127.0.0.1:8792/masjid/x', undefined)).toBe(false)
    expect(srv.localPreview('https://jejakmasjid.my/masjid/x', '1')).toBe(false)
    expect(srv.localPreview('https://127.0.0.1.nip.io/masjid/x', '1')).toBe(false)
  })
  it('activation: the deploy config allowlists MyTOWN only; no tracked config sets the preview flag', () => {
    const wrangler = readFileSync('wrangler.jsonc', 'utf8')
    expect(wrangler.match(/"VISUAL_DIRECTIONS_VENUES": "([^"]*)"/)?.[1]).toBe(SLUG)
    for (const f of ['wrangler.jsonc', 'vite.config.ts', 'package.json'])
      expect(readFileSync(f, 'utf8')).not.toMatch(/JM075_LOCAL_PREVIEW/)
    // Switched on, but the evidence gates still decide: with open holds the production page is
    // unchanged (guide null) whether or not the private media were bundled.
    expect(srv.guideViewFor(SLUG, SLUG, false, srv.GUIDE_RECORDS, TEST_ASSETS)).toBeNull()
    expect(srv.guideViewFor(SLUG, SLUG, false, srv.GUIDE_RECORDS, {})).toBeNull()
  })
  describe('loader', () => {
    beforeEach(() => {
      vi.mocked(getMasjidPage).mockResolvedValue({ status: 200, body: mytown })
      vi.mocked(getFacilityCatalogue).mockResolvedValue({ status: 200, body: facilityCatalogue })
      vi.mocked(getPrayerTimes).mockResolvedValue({ status: 503, body: null })
      allowlist = SLUG
    })
    it('production host + allowlist + flag: page unchanged, guide null', async () => {
      vi.stubEnv('VITE_JM075_LOCAL_PREVIEW', '1')
      requestUrl = `https://jejakmasjid.my/masjid/${SLUG}`
      const r = (await loadMasjid({ data: { slug: SLUG } })) as Awaited<ReturnType<typeof loadMasjid>>
      expect(r.guide).toBeNull()
      expect(r.page.photos).toHaveLength(2)
    })
    it('loopback + flag + allowlist: preview view, raw photos removed', async () => {
      vi.stubEnv('VITE_JM075_LOCAL_PREVIEW', '1')
      requestUrl = `http://127.0.0.1:8792/masjid/${SLUG}`
      const r = (await loadMasjid({ data: { slug: SLUG } })) as Awaited<ReturnType<typeof loadMasjid>>
      expect(r.guide?.mode).toBe('preview')
      expect(JSON.stringify(r)).not.toMatch(/imagedelivery/)
    })
  })
})

describe('F8 facility proof counts stay true when photos are hidden', () => {
  it('trust line says the photos are not shown here', () => {
    expect(facilityTrustLine({ ...publicFacilities[0] }, { photosHidden: true })).toBe(
      'Confirmed by 4 visitors · 2 photos (not shown on this page) · last checked 12 Oct 2026',
    )
    expect(markup()).toContain('2 photos (not shown on this page)')
  })
})

describe('F9 prayer times must be for today in Kuala Lumpur', () => {
  const at = (d: string, hhmm: string) => `${d}T${hhmm}:00+08:00`
  const day = (d: string) => ({
    subuh: at(d, '06:01'), zohor: at(d, '13:14'), asar: at(d, '16:37'), maghrib: at(d, '19:12'), isyak: at(d, '20:26'),
    timeZone: 'Asia/Kuala_Lumpur',
  })
  it('stale (yesterday in KL) is dropped; today is kept; KL midnight boundary respected', () => {
    const now = Date.parse('2026-12-23T00:10:00+08:00')
    expect(prayersForToday(day('2026-12-22'), now)).toBeNull()
    expect(prayersForToday(day('2026-12-23'), now)).toEqual(day('2026-12-23'))
    expect(prayersForToday(null, now)).toBeNull()
  })
  it('the fallback links the e-Solat home page (WLY01 by default) and names the zone', () => {
    expect(ESOLAT_URL).toBe('https://www.e-solat.gov.my/')
    const html = markup({ prayers: null })
    expect(html).toContain('href="https://www.e-solat.gov.my/"')
    expect(html).toMatch(/WLY01 \(Kuala Lumpur, Putrajaya\)/)
  })
})

describe('F10/F11 gallery gestures and focus', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
    Element.prototype.scrollTo = vi.fn()
  })
  const title = () => document.getElementById('vd-viewer-title')?.textContent
  const pointer = (el: Element, type: string, id: number, x: number, primary: boolean) =>
    fireEvent(el, Object.assign(new Event(type, { bubbles: true }), { pointerId: id, clientX: x, clientY: 100, isPrimary: primary }))
  it('a two-finger pinch or a cancelled touch never changes the photo; one-finger swipe does', () => {
    render(createElement(GuideGallery, { photos: RELEASE.photos }))
    act(() => fireEvent.click(screen.getByRole('button', { name: /Enlarge photo 1/ })))
    const frame = document.querySelector('.vd-viewer-frame')!
    pointer(frame, 'pointerdown', 1, 200, true)
    pointer(frame, 'pointerdown', 2, 260, false)
    pointer(frame, 'pointerup', 1, 20, true)
    pointer(frame, 'pointerup', 2, 320, false)
    expect(title()).toBe('Photo 1 of 7')
    pointer(frame, 'pointerdown', 5, 200, true)
    pointer(frame, 'pointerdown', 6, 260, false)
    pointer(frame, 'pointerup', 6, 320, false)
    pointer(frame, 'pointerup', 5, 20, true)
    expect(title()).toBe('Photo 1 of 7')
    pointer(frame, 'pointerdown', 3, 200, true)
    pointer(frame, 'pointercancel', 3, 200, true)
    pointer(frame, 'pointerup', 3, 20, true)
    expect(title()).toBe('Photo 1 of 7')
    pointer(frame, 'pointerdown', 4, 200, true)
    pointer(frame, 'pointerup', 4, 20, true)
    expect(title()).toBe('Photo 2 of 7')
  })
  it('QA-F4 page pinch-zoomed (visualViewport.scale > 1): frame hands pan-x back to the browser and swipes keep the photo; zooming out restores swipe', () => {
    const vv = Object.assign(new EventTarget(), { scale: 1 })
    const had = Object.getOwnPropertyDescriptor(window, 'visualViewport')
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: vv })
    try {
      render(createElement(GuideGallery, { photos: RELEASE.photos }))
      act(() => fireEvent.click(screen.getByRole('button', { name: /Enlarge photo 1/ })))
      const frame = document.querySelector('.vd-viewer-frame') as HTMLElement
      expect(frame.dataset.pageZoom).toBeUndefined()
      // Page zoom while the viewer is open: attribute set on resize, before any drag starts.
      act(() => {
        vv.scale = 2
        vv.dispatchEvent(new Event('resize'))
      })
      expect(frame.dataset.pageZoom).toBe('on')
      pointer(frame, 'pointerdown', 7, 200, true)
      pointer(frame, 'pointerup', 7, 20, true)
      expect(title()).toBe('Photo 1 of 7')
      // Browser takes the pan: pointercancel mid-drag is harmless.
      pointer(frame, 'pointerdown', 8, 200, true)
      pointer(frame, 'pointercancel', 8, 200, true)
      expect(title()).toBe('Photo 1 of 7')
      act(() => {
        vv.scale = 1
        vv.dispatchEvent(new Event('resize'))
      })
      expect(frame.dataset.pageZoom).toBeUndefined()
      pointer(frame, 'pointerdown', 9, 200, true)
      pointer(frame, 'pointerup', 9, 20, true)
      expect(title()).toBe('Photo 2 of 7')
    } finally {
      if (had) Object.defineProperty(window, 'visualViewport', had)
      else delete (window as { visualViewport?: unknown }).visualViewport
    }
  })
  it('opening by tapping a photo returns focus to a focusable control on close', () => {
    render(createElement(GuideGallery, { photos: RELEASE.photos }))
    act(() => fireEvent.click(document.querySelectorAll('.vd-strip img')[2]))
    expect(title()).toBe('Photo 3 of 7')
    act(() => fireEvent.click(screen.getByRole('button', { name: 'Close' })))
    expect(document.activeElement?.tagName).toBe('BUTTON')
    expect(document.activeElement?.textContent).toMatch(/Enlarge photo 3/)
  })
})

describe('F12 a page without a guide keeps the old page', () => {
  it('listing gallery, room block, old description and raw og/JSON-LD image are all present', () => {
    const html = renderToStaticMarkup(
      createElement(MasjidPage, { page: mytown, prayers: null, ajk: false, mapKey: null, reviews: null, facilityCatalogue: pageCatalogue }),
    )
    const doc = dom(html)
    expect([...doc.querySelectorAll('.m-gallery img')].map((i) => i.getAttribute('src'))).toEqual([RAW('person-hero'), RAW('congregation')])
    expect(doc.querySelector('[aria-label="Where to find it"]')?.textContent).toContain('Level 5 · MyTOWN, Blue Zone')
    expect(html).not.toMatch(/vd-|visual-directions/)
    const s = masjidSeo(mytown)
    expect(meta(s, 'description')).toBe(
      'Lokasi: Level 5, MyTOWN, Blue Zone, Blue Zone lift or escalator up to Level 5. Waktu solat hari ini, kemudahan dan foto pengunjung di Jejak Masjid.',
    )
    expect(meta(s, 'og:image')).toBe(RAW('person-hero'))
    expect(mosqueJsonLd(mytown, false, pageCatalogue)).toHaveProperty('image', [RAW('person-hero'), RAW('congregation')])
  })
})

describe('F14 gallery shows the whole photo', () => {
  it('QA-F1 viewer touch-action: pan-y pinch-zoom unzoomed (script owns horizontal swipe); pan-x restored when zoomed', () => {
    const css = readFileSync('src/styles.css', 'utf8')
    const rule = (sel: string) => {
      const i = css.indexOf(`${sel} {`)
      return i < 0 ? '' : css.slice(i, css.indexOf('}', i)).replace(/\/\*[\s\S]*?\*\//g, '')
    }
    expect(rule('.vd-viewer-frame')).toMatch(/touch-action: pan-y pinch-zoom;/)
    expect(rule('.vd-viewer-frame')).not.toMatch(/pan-x/)
    // Button zoom and (QA-F4) a pinch-zoomed page share the rule that gives pan-x back.
    expect(rule(".vd-viewer-frame[data-page-zoom='on']")).toMatch(/touch-action: pan-x pan-y pinch-zoom;/)
    expect(css).toMatch(/\.vd-viewer-frame\[data-zoom='on'\],\s*\.vd-viewer-frame\[data-page-zoom='on'\] \{/)
    // The strip keeps native horizontal swipe (scroll-snap).
    expect(rule('.vd-strip')).toMatch(/touch-action: pan-x pan-y pinch-zoom;/)
  })
  it('strip images use object-fit: contain', () => {
    const css = readFileSync('src/styles.css', 'utf8')
    const rule = css.slice(css.indexOf('.vd-shot img {'), css.indexOf('}', css.indexOf('.vd-shot img {')))
    expect(rule).toMatch(/object-fit: contain/)
  })
  it('targets are at least 44 px and pinch zoom is never disabled', () => {
    const css = readFileSync('src/styles.css', 'utf8')
    for (const rule of ['.vd-floor {', '.vd-icon {']) {
      const body = css.slice(css.indexOf(rule), css.indexOf('}', css.indexOf(rule)))
      expect(body).toMatch(/min-height: 46px|height: 46px/)
    }
    expect(css).not.toMatch(/user-scalable/)
  })
})
