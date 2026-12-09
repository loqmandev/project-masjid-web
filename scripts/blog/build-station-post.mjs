#!/usr/bin/env node
// Builds the blog post "Senarai masjid dekat stesen LRT, MRT & KTM" (JM-006) from the rail walk data (JM-003/JM-010).
//
// Inputs (read only, nothing here touches a database):
//   --pairs     backend scripts/transit/seed/pairs.csv       (station -> place walks, <= 15 min)
//   --stations  backend scripts/transit/seed/seed-1-stations.sql (station names, slugs, lines, line order)
//   --places    scripts/blog/data/station-post-places.json   (prod place type + name, masjid only)
//   --out       src/content/blog/<slug>.md
//
// Rerun after a data reload:
//   1. node scripts/blog/build-station-post.mjs --print-sql > /tmp/q.sql   (the read-only SELECT for the pair ids)
//   2. run that SELECT on prod MAIN read-only, save the JSON lines (one row per line) to /tmp/places.jsonl
//   3. node scripts/blog/build-station-post.mjs --places-from /tmp/places.jsonl   (rewrites data/station-post-places.json)
//   4. node scripts/blog/build-station-post.mjs   (rewrites the markdown)
// Paths default to the backend checkout next to this repo (../project-masjid-backend-cf).
import { readFileSync, writeFileSync } from 'node:fs'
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
const OUT = args.out ?? `${repo}/src/content/blog/masjid-dekat-stesen-lrt-mrt-ktm.md`

export const SLUG = 'masjid-dekat-stesen-lrt-mrt-ktm'
export const PUBLISHED = '2026-12-09'

/** Line order and Malay names. Lines not listed here are left out. */
export const LINES = [
  ['KJ', 'LRT Laluan Kelana Jaya'],
  ['AG', 'LRT Laluan Ampang'],
  ['SP', 'LRT Laluan Sri Petaling'],
  ['SA', 'LRT Laluan Shah Alam'],
  ['KG', 'MRT Laluan Kajang'],
  ['PY', 'MRT Laluan Putrajaya'],
  ['MR', 'Monorel KL'],
  ['KB', 'KTM Komuter Batu Caves - Pulau Sebang'],
  ['KD', 'KTM Komuter Tanjung Malim - Pelabuhan Klang'],
  ['ERL', 'KLIA Transit'],
  ['BRT', 'BRT Sunway'],
]

/**
 * Places typed `masjid` in prod that are not a masjid, or sit in the wrong place, or are a duplicate pin of a masjid
 * already listed (masjid-transit SPEC §4 and a manual read of the 111 rows, 9 Dec 2026). Fix the data, then remove.
 */
export const EXCLUDE = {
  '7d48ac36-e314-4b71-a661-94fdb5072424': 'The Majestic Hotel Kuala Lumpur: hotel prayer room',
  '601b94f4-dbc8-4cdf-9e0b-0e7be412e5bd': 'Prayer Room Asia School of Business: prayer room',
  '1406021': 'SURAU IPD DANG WANGI (MASJID BESAR): police station surau',
  'bede1fb9-5e5c-4583-a931-89d8362b6b2d': 'Petronas Dataran Kuala Kubu Bharu: petrol station surau',
  '1216004': 'MASJID NUR EHSAN, KG.TEMPURONG, KUALA PENYU: a Sabah masjid pinned in the Klang Valley',
  '1005082': 'MASJID DARUL EHSAN: duplicate of MASJID DARUL EHSAN SUBANG JAYA (7 m apart)',
  'c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9': 'MASJID AL EHSAN: duplicate of Masjid Al-Ehsan SS4A Kelana Jaya',
}

/** Station display names that differ from the seed. */
const STATION_NAMES = { 'pelabuhan-klang-selatan': 'Pelabuhan Klang' }

const ACRONYMS = ['KL', 'KLIA', 'IJN', 'MSU', 'TNB', 'USJ', 'IPD', 'UiTM', 'UPM', 'UKM', 'KPJ']
const LOWER = new Set(['bin', 'binti'])

/**
 * `MASJID AL - HIDAYAH (SENTUL)` -> `Masjid Al-Hidayah (Sentul)`. Names already in title case
 * (`Masjid Al-Ehsan SS4A Kelana Jaya`) are only tidied.
 */
export function displayName(raw) {
  const s = raw.trim().replace(/[,\s]+$/, '').replace(/\s+-\s*|\s*-\s+/g, '-').replace(/\s+/g, ' ')
  const titled = s.split(' ').every((w) => !/[A-Za-z]/.test(w) || (/^[^a-z]*[A-Z]/.test(w) && /[a-z]/.test(w)) || /\d/.test(w))
  if (titled) return s
  return s
    .split(' ')
    .map((word, wi) => {
      const bare = word.replace(/[^A-Za-z0-9']/g, '')
      const acronym = ACRONYMS.find((a) => a.toUpperCase() === bare.toUpperCase())
      if (acronym) return word.replace(bare, acronym)
      if (/\d/.test(bare)) return word.toUpperCase()
      if (wi > 0 && LOWER.has(bare.toLowerCase())) return word.toLowerCase()
      return word.toLowerCase().replace(/(^|[-(.])([a-z])/g, (_, p, c) => p + c.toUpperCase())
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

/** Reads stations and line order from the seed SQL (VALUES tuples only). */
export function parseStations(sql) {
  const stations = new Map()
  const order = new Map()
  for (const m of sql.matchAll(/INSERT INTO transit_station\([^)]*\) VALUES\('([^']*)','([^']*)','((?:[^']|'')*)'/g))
    stations.set(m[1], { id: m[1], slug: m[2], name: m[3].replace(/''/g, "'") })
  for (const m of sql.matchAll(/INSERT INTO transit_line_station\([^)]*\) VALUES\('([^']*)','([^']*)',(\d+)/g)) {
    if (!order.has(m[1])) order.set(m[1], [])
    order.get(m[1]).push({ stationId: m[2], seq: Number(m[3]) })
  }
  for (const list of order.values()) list.sort((a, b) => a.seq - b.seq)
  return { stations, order }
}

/** Groups masjid walks by line -> station (line order) -> masjid (walk order). */
export function buildModel({ pairs, stations, order, places }) {
  const bySlug = new Map()
  for (const p of pairs) {
    const place = places[p.masjid_id]
    if (!place || (place.type ?? 'masjid') !== 'masjid' || EXCLUDE[p.masjid_id]) continue
    const walk = Number(p.walk_min)
    if (!Number.isFinite(walk) || walk > 15) continue
    if (!bySlug.has(p.station_slug)) bySlug.set(p.station_slug, [])
    bySlug.get(p.station_slug).push({
      id: p.masjid_id,
      name: displayName(place.name),
      walkMin: Math.max(1, Math.round(walk)),
      walkM: Number(p.walk_m),
      exit: exitLabel(p.exit_name ?? ''),
      check: p.confidence !== 'high',
    })
  }
  for (const list of bySlug.values()) list.sort((a, b) => a.walkM - b.walkM || a.name.localeCompare(b.name))
  const lines = []
  for (const [code, name] of LINES) {
    const seq = order.get(code) ?? []
    const st = []
    for (const { stationId } of seq) {
      const s = stations.get(stationId)
      const masjids = s && bySlug.get(s.slug)
      if (masjids?.length) st.push({ slug: s.slug, name: STATION_NAMES[s.slug] ?? s.name, masjids })
    }
    if (st.length) lines.push({ code, name, stations: st })
  }
  return lines
}

const mdEscape = (s) => s.replace(/([\\[\]*_`])/g, '\\$1')
const anchor = (code) => `laluan-${code.toLowerCase()}`

export function renderPost(lines) {
  const stationSlugs = new Set(lines.flatMap((l) => l.stations.map((s) => s.slug)))
  const masjidIds = new Set(lines.flatMap((l) => l.stations.flatMap((s) => s.masjids.map((m) => m.id))))
  const out = []
  out.push('---')
  out.push('title: Senarai masjid dekat stesen LRT, MRT & KTM')
  out.push(
    `description: ${masjidIds.size} masjid dalam 15 minit berjalan kaki dari stesen LRT, MRT, Monorel, KTM Komuter dan KLIA Transit, disusun ikut laluan dan stesen. Untuk singgah berbuka dan tarawih sepanjang Ramadan.`,
  )
  out.push(`datePublished: ${PUBLISHED}`)
  out.push(`dateModified: ${PUBLISHED}`)
  out.push('---')
  out.push('')
  out.push(
    'Ramadan selalu membuka ruang untuk singgah. Berbuka di masjid berhampiran tempat kerja, tarawih di masjid yang belum pernah dijejaki, atau solat Maghrib sebentar sebelum menyambung perjalanan pulang.',
  )
  out.push('')
  out.push(
    `Untuk yang bergerak dengan tren, senarai ini menghimpunkan ${masjidIds.size} masjid yang boleh dicapai dengan berjalan kaki dari ${stationSlugs.size} stesen di Lembah Klang dan sekitarnya. Setiap laluan disusun ikut stesen. Setiap stesen menyenaraikan masjid dalam 15 minit berjalan kaki, bersama pintu keluar yang sesuai jika ada.`,
  )
  out.push('')
  out.push('Satu stesen, satu masjid. Langkah kecil pun tetap satu jejak.')
  out.push('')
  out.push('## Cara membaca senarai ini')
  out.push('')
  out.push('- Minit berjalan kaki dikira ikut laluan pejalan kaki dari pintu stesen, bukan jarak garis lurus.')
  out.push(
    '- Tanda **anggaran** bermaksud laluannya belum pasti. Mungkin ada jalan besar tanpa laluan pejalan kaki, jalan dalam kawasan persendirian, atau pintu stesen yang belum dipetakan. Semak laluan dahulu, terutama selepas gelap.',
  )
  out.push('- Senarai ini memuatkan masjid sahaja. Surau tidak dimasukkan.')
  out.push('- Waktu berbuka dan tarawih berbeza antara masjid. Semak maklumat terkini masjid dalam aplikasi Jejak Masjid.')
  out.push('')
  out.push('## Laluan')
  out.push('')
  for (const l of lines) out.push(`- [${l.name}](#${anchor(l.code)})`)
  for (const l of lines) {
    const count = new Set(l.stations.flatMap((s) => s.masjids.map((m) => m.id))).size
    out.push('')
    out.push(`## [${l.name}](/laluan/${l.code.toLowerCase()}) {#${anchor(l.code)}}`)
    out.push('')
    out.push(`${count} masjid di ${l.stations.length} stesen.`)
    out.push('')
    out.push(`[Import laluan ini ke Jejak Masjid](/wishlist/laluan/${l.code.toLowerCase()})`)
    for (const s of l.stations) {
      out.push('')
      out.push(`### [Stesen ${mdEscape(s.name)}](/stesen/${s.slug})`)
      out.push('')
      for (const m of s.masjids) {
        const walk = m.check
          ? `lebih kurang ${m.walkMin} minit berjalan kaki (anggaran)`
          : `${m.walkMin} minit berjalan kaki`
        out.push(`- **${mdEscape(m.name)}**: ${walk}${m.exit ? `, keluar ikut ${mdEscape(m.exit)}` : ''}`)
      }
      out.push('')
      out.push(`[Import ke Jejak Masjid](/wishlist/stesen/${s.slug})`)
    }
  }
  out.push('')
  out.push('## Sebelum bertolak')
  out.push('')
  out.push(
    'Data laluan pejalan kaki datang daripada OpenStreetMap dan disemak semula dari semasa ke semasa. Jika ada masjid yang tertinggal atau maklumat yang kurang tepat, laporkan melalui aplikasi Jejak Masjid.',
  )
  out.push('')
  out.push(
    'Setiap kunjungan boleh dicatat sebagai jejak peribadi dalam [aplikasi Jejak Masjid](/download). Tiada perlumbaan, cuma catatan perjalanan sendiri.',
  )
  out.push('')
  out.push('Semoga setiap langkah ke masjid pada Ramadan ini membawa ketenangan.')
  out.push('')
  return out.join('\n')
}

export function stats(lines) {
  const rows = lines.flatMap((l) => l.stations.flatMap((s) => s.masjids.map((m) => ({ key: `${s.slug}|${m.id}`, ...m }))))
  return {
    lines: lines.length,
    stations: new Set(lines.flatMap((l) => l.stations.map((s) => s.slug))).size,
    masjids: new Set(rows.map((m) => m.id)).size,
    rows: new Set(rows.map((m) => m.key)).size,
    checkRows: new Set(rows.filter((m) => m.check).map((m) => m.key)).size,
  }
}

function main() {
  const pairs = parseCsv(readFileSync(PAIRS, 'utf8'))
  if (args['print-sql']) {
    const ids = [...new Set(pairs.map((p) => p.masjid_id))].sort()
    process.stdout.write(
      `SELECT id,name,type,active FROM masjid WHERE id IN (${ids.map((i) => `'${i.replace(/'/g, "''")}'`).join(',')})\n`,
    )
    return
  }
  if (args['places-from']) {
    const wanted = new Set(pairs.map((p) => p.masjid_id))
    const places = {}
    for (const line of readFileSync(args['places-from'], 'utf8').split('\n')) {
      if (!line.trim()) continue
      const r = JSON.parse(line)
      const type = r.type ?? 'masjid' // NULL counts as masjid
      if (!wanted.has(r.id) || type !== 'masjid' || r.active === 0) continue
      places[r.id] = { name: r.name, type }
    }
    const sorted = Object.fromEntries(Object.entries(places).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(PLACES, `${JSON.stringify({ source: 'prod masjid table, read only', places: sorted }, null, 1)}\n`)
    console.error(`wrote ${Object.keys(sorted).length} masjid rows to ${PLACES}`)
    return
  }
  const { stations, order } = parseStations(readFileSync(STATIONS, 'utf8'))
  const { places } = JSON.parse(readFileSync(PLACES, 'utf8'))
  const lines = buildModel({ pairs, stations, order, places })
  writeFileSync(OUT, renderPost(lines))
  console.error(JSON.stringify({ out: OUT, ...stats(lines) }))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
