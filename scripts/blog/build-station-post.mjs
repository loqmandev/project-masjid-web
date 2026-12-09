#!/usr/bin/env node
// Builds the data for the blog post "Masjid & Surau Berdekatan Stesen LRT, MRT & KTM" (JM-006) from the rail walk data
// (JM-003/JM-010). The page itself (design A, sketch 096) is rendered by src/components/StationPost.tsx from the JSON
// this script writes; the markdown file only carries the front matter.
//
// Inputs (read only, nothing here touches a database):
//   --pairs     backend scripts/transit/seed/pairs.csv          (station -> place walks, <= 15 min)
//   --stations  backend scripts/transit/seed/seed-1-stations.sql (station names, slugs, lines, line order, colours)
//   --places    scripts/blog/data/station-post-places.json      (prod place name, type and canonical slug)
//   --out       src/content/blog/<slug>.stations.json
//
// Place types (owner, 9 Dec 2026): masjid (NULL counts as masjid), surau and mini surau. Institution is never listed.
//
// Rerun after a data reload:
//   1. node scripts/blog/build-station-post.mjs --print-sql > /tmp/q.sql   (the read-only SELECT for the pair ids)
//   2. run that SELECT on prod MAIN read-only, save the JSON lines (one row per line) to /tmp/places.jsonl
//   3. node scripts/blog/build-station-post.mjs --places-from /tmp/places.jsonl   (rewrites data/station-post-places.json)
//   4. node scripts/blog/build-station-post.mjs   (rewrites the JSON and the front matter dates)
// Without step 2 (no prod read), `--provisional <dir-with-sitemap-pages>` fills surau names/types from pairs.csv and slugs
// by matching names against the public masjid sitemap (GET /api/public/masjid-sitemap?page=N saved as N.json). The data
// file then says `"provisional": true` and the post should not ship until steps 1-3 run.
// Paths default to the backend checkout next to this repo (../project-masjid-backend-cf).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, '../..')
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith('--')) acc.push([a.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : 'true'])
    return acc
  }, []),
)
const backendSeed = resolve(repo, '../project-masjid-backend-cf/scripts/transit/seed')
const PAIRS = args.pairs ?? `${backendSeed}/pairs.csv`
const STATIONS = args.stations ?? `${backendSeed}/seed-1-stations.sql`
const PLACES = args.places ?? `${here}/data/station-post-places.json`
export const SLUG = 'masjid-dekat-stesen-lrt-mrt-ktm'
const OUT = args.out ?? `${repo}/src/content/blog/${SLUG}.stations.json`
const MD = `${repo}/src/content/blog/${SLUG}.md`

export const PUBLISHED = '2026-12-09'
export const UPDATED = args.updated ?? new Date().toISOString().slice(0, 10)

/** Place types listed (owner, 9 Dec 2026). NULL type = masjid. `mini surau` is shown as "Surau". */
export const PLACE_TYPES = ['masjid', 'surau', 'mini surau']
export const WALK_MAX_MIN = 15

/** Line order, mode and the Malay name people search for. Lines not listed here are left out. */
export const LINES = [
  ['KJ', 'LRT', 'Laluan Kelana Jaya'],
  ['AG', 'LRT', 'Laluan Ampang'],
  ['SP', 'LRT', 'Laluan Sri Petaling'],
  ['SA', 'LRT', 'Laluan Shah Alam'],
  ['KG', 'MRT', 'Laluan Kajang'],
  ['PY', 'MRT', 'Laluan Putrajaya'],
  ['MR', 'Monorel', 'Monorel KL'],
  ['KB', 'KTM', 'Laluan Batu Caves - Pulau Sebang'],
  ['KD', 'KTM', 'Laluan Pelabuhan Klang'],
  ['ERL', 'ERL', 'KLIA Transit'],
  ['BRT', 'BRT', 'BRT Sunway'],
]

/**
 * Places that are not a public masjid/surau, sit in the wrong place, or are a duplicate pin of a place already listed
 * (masjid-transit SPEC §4 and a manual read of the rows, 9 Dec 2026). Fix the data, then remove.
 */
export const EXCLUDE = {
  '7d48ac36-e314-4b71-a661-94fdb5072424': 'The Majestic Hotel Kuala Lumpur: hotel prayer room typed masjid',
  '601b94f4-dbc8-4cdf-9e0b-0e7be412e5bd': 'Prayer Room Asia School of Business: prayer room typed masjid',
  '1406021': 'SURAU IPD DANG WANGI (MASJID BESAR): police station surau typed masjid',
  'bede1fb9-5e5c-4583-a931-89d8362b6b2d': 'Petronas Dataran Kuala Kubu Bharu: petrol station surau',
  '1216004': 'MASJID NUR EHSAN, KG.TEMPURONG, KUALA PENYU: a Sabah masjid pinned in the Klang Valley',
  '1005082': 'MASJID DARUL EHSAN: duplicate of MASJID DARUL EHSAN SUBANG JAYA (7 m apart)',
  'c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9': 'MASJID AL EHSAN: duplicate of Masjid Al-Ehsan SS4A Kelana Jaya',
}

/** Station display names that differ from the seed. */
const STATION_NAMES = { 'pelabuhan-klang-selatan': 'Pelabuhan Klang' }

const ACRONYMS = ['KL', 'KLCC', 'KLIA', 'IJN', 'MSU', 'TNB', 'USJ', 'IPD', 'UiTM', 'UPM', 'UKM', 'KPJ', 'TRX', 'PPR', 'LRT', 'MRT', 'KTM', 'AIA', 'BBCC', 'GMBB', 'KWC', 'TA', 'PNB', 'IKEA', 'AEON', 'PKNS', 'BPMB', 'FGV', 'LG', 'LG1']
const LOWER = new Set(['bin', 'binti'])

/**
 * `MASJID AL - HIDAYAH (SENTUL)` -> `Masjid Al-Hidayah (Sentul)`. Names already in mixed case
 * (`Masjid Al-Ehsan SS4A Kelana Jaya`) are only tidied.
 */
export function displayName(raw) {
  const s = raw.trim().replace(/[,\s]+$/, '').replace(/\s+-\s*|\s*-\s+/g, '-').replace(/\s+/g, ' ')
  const title = (w) => w.toLowerCase().replace(/(^|[-(.@/])([a-z])/g, (_, p, c) => p + c.toUpperCase())
  return s
    .split(' ')
    .map((word, wi) => {
      const bare = word.replace(/[^A-Za-z0-9']/g, '')
      const acronym = ACRONYMS.find((a) => a.toUpperCase() === bare.toUpperCase())
      if (acronym) return word.replace(bare, acronym)
      if (/\d/.test(bare)) return word.toUpperCase()
      if (wi > 0 && LOWER.has(bare.toLowerCase())) return word.toLowerCase()
      // Only ALL-CAPS or all-lowercase words change; mixed case (`SS4A`, `UiTM`, `McD`) is kept.
      if (bare === bare.toUpperCase() || bare === bare.toLowerCase()) return title(word)
      return word
    })
    .join(' ')
}

/** `Pintu A | Jalan Reko` -> `Pintu A (Jalan Reko)`; `Gate A` -> `Pintu A`. */
export function exitLabel(raw) {
  const s = raw.trim().replace(/^Gate\b/, 'Pintu')
  if (!s) return ''
  const [head, ...rest] = s.split('|').map((x) => x.trim()).filter(Boolean)
  return rest.length ? `${head} (${rest.join(', ')})` : head
}

export function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (cell += '"'), i++
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') row.push(cell), (cell = '')
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell), rows.push(row), (row = []), (cell = '')
    } else cell += c
  }
  if (cell || row.length) row.push(cell), rows.push(row)
  const [header, ...body] = rows.filter((r) => r.length > 1)
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])))
}

/** Reads stations (with their line codes), line colours and line order from the seed SQL (VALUES tuples only). */
export function parseStations(sql) {
  const stations = new Map()
  const order = new Map()
  const colours = new Map()
  for (const m of sql.matchAll(/INSERT INTO transit_line\([^)]*\) VALUES\('([^']*)','((?:[^']|'')*)','(#[0-9A-Fa-f]{6})'/g))
    colours.set(m[1], m[3])
  for (const m of sql.matchAll(/INSERT INTO transit_station\([^)]*\) VALUES\('([^']*)','([^']*)','((?:[^']|'')*)','[^']*','((?:[^']|'')*)'/g)) {
    let codes = []
    try {
      codes = JSON.parse(m[4].replace(/''/g, "'")).map((l) => l.code)
    } catch {}
    stations.set(m[1], { id: m[1], slug: m[2], name: m[3].replace(/''/g, "'"), codes })
  }
  for (const m of sql.matchAll(/INSERT INTO transit_line_station\([^)]*\) VALUES\('([^']*)','([^']*)',(\d+)/g)) {
    if (!order.has(m[1])) order.set(m[1], [])
    order.get(m[1]).push({ stationId: m[2], seq: Number(m[3]) })
  }
  for (const list of order.values()) list.sort((a, b) => a.seq - b.seq)
  return { stations, order, colours }
}

const typeOf = (t) => (t == null || t === '' ? 'masjid' : t)
/** "masjid" or "surau" (mini surau shows as surau). */
export const kindOf = (t) => (typeOf(t) === 'masjid' ? 'masjid' : 'surau')

/**
 * Station -> places (masjids first, then suraus; each by walk then name), lines in LINES order with every station in
 * line order (stations with no place stay, empty).
 */
export function buildModel({ pairs, stations, order, colours, places }) {
  const bySlug = new Map()
  for (const p of pairs) {
    const place = places[p.masjid_id]
    if (!place || EXCLUDE[p.masjid_id] || !PLACE_TYPES.includes(typeOf(place.type))) continue
    const walk = Number(p.walk_min)
    if (!Number.isFinite(walk) || walk > WALK_MAX_MIN) continue
    const list = bySlug.get(p.station_slug) ?? []
    if (list.some((x) => x.id === p.masjid_id)) continue
    list.push({
      id: p.masjid_id,
      name: displayName(place.name),
      slug: place.slug ?? null,
      kind: kindOf(place.type),
      walkMin: Math.max(1, Math.round(walk)),
      walkM: Number(p.walk_m),
      exit: exitLabel(p.exit_name ?? ''),
      estimate: p.confidence !== 'high',
    })
    bySlug.set(p.station_slug, list)
  }
  const rank = (k) => (k === 'masjid' ? 0 : 1)
  for (const list of bySlug.values())
    list.sort((a, b) => rank(a.kind) - rank(b.kind) || a.walkM - b.walkM || a.name.localeCompare(b.name))

  const known = new Set(LINES.map(([c]) => c))
  const stationOut = {}
  const lines = []
  for (const [code, mode, name] of LINES) {
    const seq = order.get(code) ?? []
    const slugs = []
    for (const { stationId } of seq) {
      const s = stations.get(stationId)
      if (!s) continue
      slugs.push(s.slug)
      if (!stationOut[s.slug])
        stationOut[s.slug] = {
          name: STATION_NAMES[s.slug] ?? s.name,
          lines: LINES.map(([c]) => c).filter((c) => s.codes.includes(c) && known.has(c)),
          places: (bySlug.get(s.slug) ?? []).map(({ id: _id, walkM: _m, ...rest }) => rest),
        }
    }
    if (slugs.length) lines.push({ code, mode, name, colour: colours.get(code) ?? '#06766F', stations: slugs })
  }
  const ids = { masjid: new Set(), surau: new Set() }
  for (const slug of Object.keys(stationOut)) for (const p of bySlug.get(slug) ?? []) ids[p.kind].add(p.id)
  return { lines, stations: stationOut, ids }
}

export function stats(model) {
  const used = new Set(model.lines.flatMap((l) => l.stations))
  return {
    lines: model.lines.length,
    stations: [...used].filter((s) => model.stations[s].places.length).length,
    stationsTotal: used.size,
    masjid: model.ids.masjid.size,
    surau: model.ids.surau.size,
  }
}

// ---------- provisional slugs (no prod read) ----------

const slugify = (v) =>
  v.replace(/['’`]/g, '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, ' dan ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
/** Klang Valley slug suffixes, used to break a tie between two places of the same name elsewhere in Malaysia. */
const KV = ['kuala-lumpur', 'petaling', 'gombak', 'hulu-langat', 'klang', 'sepang', 'putrajaya', 'lembah-pantai', 'kepong', 'cheras', 'titiwangsa', 'bangsar', 'setiawangsa', 'wangsa-maju', 'batu', 'segambut', 'bukit-bintang', 'seputeh', 'bandar-tun-razak', 'kuala-selangor', 'hulu-selangor', 'seremban']
export function matchSlug(name, sitemap) {
  const base = slugify(name)
  if (!base) return null
  const hits = sitemap.filter((s) => s === base || s.startsWith(`${base}-`))
  const exactish = hits.filter((s) => s === base || KV.some((k) => s === `${base}-${k}`))
  if (exactish.length === 1) return exactish[0]
  return hits.length === 1 ? hits[0] : null
}

function main() {
  const pairs = parseCsv(readFileSync(PAIRS, 'utf8'))
  if (args['print-sql']) {
    const ids = [...new Set(pairs.map((p) => p.masjid_id))].sort()
    process.stdout.write(
      `SELECT m.id,m.name,m.type,m.active,(SELECT s.slug FROM masjid_slug s WHERE s.masjid_id=m.id AND s.is_canonical=1) AS slug FROM masjid m WHERE m.id IN (${ids.map((i) => `'${i.replace(/'/g, "''")}'`).join(',')})\n`,
    )
    return
  }
  if (args['places-from']) {
    const wanted = new Set(pairs.map((p) => p.masjid_id))
    const places = {}
    for (const line of readFileSync(args['places-from'], 'utf8').split('\n')) {
      if (!line.trim()) continue
      const r = JSON.parse(line)
      const type = typeOf(r.type)
      if (!wanted.has(r.id) || !PLACE_TYPES.includes(type) || r.active === 0) continue
      places[r.id] = { name: r.name, type, slug: r.slug ?? null }
    }
    const sorted = Object.fromEntries(Object.entries(places).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(PLACES, `${JSON.stringify({ source: 'prod masjid table, read only', places: sorted }, null, 1)}\n`)
    console.error(`wrote ${Object.keys(sorted).length} place rows to ${PLACES}`)
    return
  }
  const stored = JSON.parse(readFileSync(PLACES, 'utf8'))
  let places = stored.places
  let provisional = !!stored.provisional
  if (args.provisional) {
    // Masjids keep their prod row (name/type checked 9 Dec); suraus come from pairs.csv. Slugs by name match.
    const dir = args.provisional
    const sitemap = readdirSync(dir)
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')).items.map((i) => i.slug))
    const next = {}
    for (const p of pairs) {
      if (next[p.masjid_id]) continue
      const prod = places[p.masjid_id]
      const type = prod ? prod.type : typeOf(p.type)
      if (!prod && type === 'masjid') continue // a pairs "masjid" that prod no longer types masjid or is inactive
      if (!PLACE_TYPES.includes(type)) continue
      const name = prod?.name ?? p.place
      next[p.masjid_id] = { name, type, slug: prod?.slug ?? matchSlug(name, sitemap) }
    }
    places = Object.fromEntries(Object.entries(next).sort(([a], [b]) => a.localeCompare(b)))
    provisional = true
    writeFileSync(
      PLACES,
      `${JSON.stringify({ source: 'masjids: prod masjid table (read only, 9 Dec); suraus: backend pairs.csv; slugs: name match on the public sitemap', provisional: true, places }, null, 1)}\n`,
    )
  }
  const { stations, order, colours } = parseStations(readFileSync(STATIONS, 'utf8'))
  const model = buildModel({ pairs, stations, order, colours, places })
  const s = stats(model)
  const data = { slug: SLUG, updated: UPDATED, provisional, counts: s, lines: model.lines, stations: model.stations }
  writeFileSync(OUT, `${JSON.stringify(data)}\n`)
  // Front matter: title/description fixed by the SEO plan; dateModified follows the data.
  writeFileSync(
    MD,
    [
      '---',
      'title: Masjid & Surau Berdekatan Stesen LRT, MRT & KTM',
      'description: Senarai masjid dan surau dalam 15 minit jalan kaki dari setiap stesen LRT, MRT, KTM & Monorel di Lembah Klang. Ada minit, pintu keluar & masjid untuk solat Jumaat.',
      'layout: stations',
      `datePublished: ${PUBLISHED}`,
      `dateModified: ${UPDATED}`,
      '---',
      '',
    ].join('\n'),
  )
  console.error(JSON.stringify({ out: OUT, provisional, ...s, slugless: Object.values(model.stations).flatMap((x) => x.places).filter((p) => !p.slug).length }))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
