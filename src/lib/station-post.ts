import { SITE, absoluteUrl } from './site'
import { BLOG_PATH, type BlogFlags, type BlogMeta, blogPostPath, formatMalayDate } from './blog'
import { holdsJumaat } from './masjid-seo'

/**
 * The "Masjid & Surau Berdekatan Stesen" blog post (JM-006, design A from sketch 096). Data comes from
 * `src/content/blog/<slug>.stations.json` (written by scripts/blog/build-station-post.mjs); everything here is pure so
 * the server-rendered HTML, the JSON-LD and the tests agree.
 *
 * Owner, 9 Dec 2026: masjid AND surau (mini surau shows as "Surau"); masjids first, then suraus, each by walk.
 * The Solat Jumaat block lists masjids only.
 */

export type PlaceKind = 'masjid' | 'surau'
export type PostPlace = {
  name: string
  slug: string | null
  kind: PlaceKind
  walkMin: number
  exit: string
  estimate: boolean
}
export type PostStation = { name: string; lines: string[]; places: PostPlace[] }
export type PostLine = { code: string; mode: string; name: string; colour: string; stations: string[] }
export type StationPostData = {
  slug: string
  updated: string
  provisional?: boolean
  counts: { lines: number; stations: number; stationsTotal: number; masjid: number; surau: number }
  lines: PostLine[]
  stations: Record<string, PostStation>
}

/** Places shown per station on the blog when its /stesen page is live; the rest sit behind "Lihat semua". */
export const BLOG_PLACES_PER_STATION = 2

// ---------- labels ----------

/** "MRT Laluan Kajang (KG)", "Monorel KL (MR)", "KLIA Transit (ERL)": the H2, named as people search. */
export function lineHeading(l: Pick<PostLine, 'code' | 'mode' | 'name'>) {
  const prefixed = l.name.startsWith(l.mode) || !l.name.startsWith('Laluan') ? l.name : `${l.mode} ${l.name}`
  return `${prefixed} (${l.code})`
}
/** The line card's id, and the blog deep link: /blog/masjid-dekat-stesen-lrt-mrt-ktm#kj opens that line. */
export const lineAnchor = (code: string) => code.toLowerCase()
/** Picker tile name: "LRT Kelana Jaya", "MRT Kajang", "Monorel KL", "KLIA Transit". */
export const lineShortName = (l: Pick<PostLine, 'mode' | 'name'>) =>
  l.name.startsWith('Laluan ') ? `${l.mode} ${l.name.slice('Laluan '.length)}` : l.name
export const stationAnchor = (slug: string) => `stesen-${slug}`
export const kindLabel = (k: PlaceKind) => (k === 'masjid' ? 'Masjid' : 'Surau')

/** "Turun Pasar Seni, keluar Pintu A, 5 minit jalan kaki" (anggaran: "lebih kurang 5 minit jalan kaki"). */
export function rowWording(station: string, p: Pick<PostPlace, 'exit' | 'walkMin' | 'estimate'>) {
  const walk = `${p.estimate ? 'lebih kurang ' : ''}${p.walkMin} minit jalan kaki`
  return `Turun ${station}, ${p.exit ? `keluar ${p.exit}, ` : ''}${walk}`
}

/** Readable text colour on a line colour (dark on the yellow/lime lines). */
export function onColour(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return lum > 0.56 ? '#1b1b1b' : '#ffffff'
}
/** A darker shade for text on white when the line colour is too light (PY yellow, MR lime). */
export function inkColour(hex: string) {
  return onColour(hex) === '#ffffff' ? hex : '#5c4a00'
}

// ---------- view ----------

export type ViewPlace = PostPlace & { href: string | null; wording: string }
export type ViewStation = {
  slug: string
  name: string
  /** Other lines at this interchange (codes, in line order). */
  interchanges: string[]
  places: ViewPlace[]
  /** How many places the station has in total (places may be trimmed). */
  total: number
  masjid: number
  surau: number
  /** "/stesen/<slug>" when station pages are on (and the list is trimmed or not). */
  stationHref: string | null
  /** "Lihat semua" target when places were trimmed. */
  moreHref: string | null
  importHref: string | null
}
export type ViewLine = PostLine & {
  heading: string
  anchor: string
  onColour: string
  ink: string
  masjid: number
  surau: number
  withPlaces: number
  stationViews: ViewStation[]
  lineHref: string | null
  importHref: string | null
}
export type JumaatRow = { station: string; stationSlug: string; lines: string[]; place: ViewPlace }
export type FaqItem = { q: string; a: string; stationLinks?: Array<{ label: string; href: string }> }
export type EnglishLine = { station: string; text: string }
export type StationPostView = {
  updated: string
  updatedLabel: string
  provisional: boolean
  counts: StationPostData['counts']
  colours: Record<string, string>
  lines: ViewLine[]
  jumaat: JumaatRow[]
  faq: FaqItem[]
  english: EnglishLine[]
  flags: BlogFlags
}

const placeHref = (p: PostPlace) => (p.slug ? `/masjid/${p.slug}` : null)

function stationView(slug: string, s: PostStation, flags: BlogFlags, lineCode: string): ViewStation {
  const all = s.places.map((p) => ({ ...p, href: placeHref(p), wording: rowWording(s.name, p) }))
  const trimmed = flags.stationPages && all.length > BLOG_PLACES_PER_STATION
  const stationHref = flags.stationPages && all.length ? `/stesen/${slug}` : null
  return {
    slug,
    name: s.name,
    interchanges: s.lines.filter((c) => c !== lineCode),
    places: trimmed ? all.slice(0, BLOG_PLACES_PER_STATION) : all,
    total: all.length,
    masjid: all.filter((p) => p.kind === 'masjid').length,
    surau: all.filter((p) => p.kind === 'surau').length,
    stationHref,
    moreHref: trimmed ? stationHref : null,
    importHref: flags.wishlist && all.length ? `/wishlist/stesen/${slug}` : null,
  }
}

/** Office-district stations first in the Solat Jumaat block (SEO plan), then other central KL stations. */
export const JUMAAT_STATIONS = [
  'tun-razak-exchange', 'klcc', 'persiaran-klcc', 'masjid-jamek', 'kl-sentral', 'muzium-negara', 'bukit-bintang', 'merdeka',
  'cochrane', 'pasar-seni', 'kuala-lumpur', 'dang-wangi', 'kampung-baru', 'ampang-park', 'bandaraya', 'sultan-ismail',
  'medan-tuanku', 'chow-kit', 'hang-tuah', 'plaza-rakyat', 'tun-sambanthan', 'bangsar', 'abdullah-hukum',
]
const JUMAAT_PER_STATION = 2

/** Masjids (never suraus) that hold Solat Jumaat near the listed stations, in that station order. */
export function jumaatRows(data: StationPostData): JumaatRow[] {
  const out: JumaatRow[] = []
  // A masjid near two listed stations appears once, at its first (office-led) position,
  // using whichever station is the shorter walk.
  const seen = new Map<string, number>()
  for (const slug of JUMAAT_STATIONS) {
    const s = data.stations[slug]
    if (!s) continue
    const masjids = s.places.filter((p) => p.kind === 'masjid' && holdsJumaat('masjid', p.name)).slice(0, JUMAAT_PER_STATION)
    for (const p of masjids) {
      const row = { station: s.name, stationSlug: slug, lines: s.lines, place: { ...p, href: placeHref(p), wording: rowWording(s.name, p) } }
      const key = p.slug ?? p.name.toLowerCase()
      const at = seen.get(key)
      if (at === undefined) {
        seen.set(key, out.length)
        out.push(row)
      } else if (p.walkMin < out[at].place.walkMin) out[at] = row
    }
  }
  return out
}

/** Every (station, place) pair whose name matches, nearest walk first. */
function findPlace(data: StationPostData, re: RegExp) {
  return Object.entries(data.stations)
    .flatMap(([slug, s]) => s.places.filter((p) => re.test(p.name)).map((p) => ({ slug, station: s.name, p })))
    .sort((a, b) => a.p.walkMin - b.p.walkMin || Number(a.p.estimate) - Number(b.p.estimate) || a.station.localeCompare(b.station))
}

function walkPhrase(station: string, p: PostPlace) {
  return `turun di Stesen ${station}${p.exit ? `, keluar ${p.exit}` : ''}, ${p.estimate ? 'lebih kurang ' : ''}${p.walkMin} minit jalan kaki`
}

function whichStationAnswer(data: StationPostData, re: RegExp, label: string) {
  const hits = findPlace(data, re)
  if (!hits.length)
    return `${label} belum ada dalam senarai ini dalam jarak 15 minit berjalan kaki dari mana-mana stesen. Semak lokasinya dalam aplikasi Jejak Masjid.`
  const [first, second] = hits
  const also = second ? ` Pilihan lain: ${walkPhrase(second.station, second.p)}.` : ''
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
  return `${cap(walkPhrase(first.station, first.p))}.${also}`
}

/** The KLCC mosque shares its name stem with several unrelated surau. Require its canonical identity. */
function klccMosqueFaq(data: StationPostData, flags: BlogFlags): FaqItem {
  const q = 'Turun stesen mana untuk ke Masjid Asy-Syakirin KLCC?'
  const mosqueSlug = 'masjid-asy-syakirin-kuala-lumpur'
  const options = [
    { slug: 'persiaran-klcc', label: 'MRT Persiaran KLCC' },
    { slug: 'klcc', label: 'LRT KLCC' },
  ].filter(({ slug }) =>
    data.stations[slug]?.places.some((p) => p.kind === 'masjid' && p.slug === mosqueSlug),
  )

  const [first, second] = options
  if (!first) {
    return { q, a: 'Semak lokasi Masjid Asy-Syakirin di Taman KLCC (Jalan Pinang) dalam aplikasi Jejak Masjid.' }
  }
  return {
    q,
    a: `Untuk ke Masjid Asy-Syakirin di Taman KLCC (Jalan Pinang), turun di ${first.label}.` +
      (second ? ` ${second.label} juga boleh.` : ''),
    ...(flags.stationPages ? { stationLinks: options.map(({ slug, label }) => ({ label, href: `/stesen/${slug}` })) } : {}),
  }
}

/** Soalan lazim (BM). Answers are built from the data; anything not in the data is phrased generally. */
export function faqItems(data: StationPostData, flags: BlogFlags): FaqItem[] {
  const trx = data.stations['tun-razak-exchange']
  const trxMasjid = trx?.places.find((p) => p.kind === 'masjid')
  const nearTrx = ['bukit-bintang', 'tun-razak-exchange', 'conlay', 'imbi', 'hang-tuah', 'merdeka', 'cochrane']
    .flatMap((slug) => (data.stations[slug]?.places ?? []).filter((p) => p.kind === 'masjid').map((p) => ({ slug, s: data.stations[slug], p })))
  const trxSurau = trx?.places.filter((p) => p.kind === 'surau').slice(0, 2).map((p) => p.name) ?? []
  let trxAnswer: string
  if (trxMasjid) trxAnswer = `${trxMasjid.name}: ${walkPhrase(trx!.name, trxMasjid)}.`
  else {
    const alt = nearTrx.find((x) => x.slug !== 'tun-razak-exchange')
    trxAnswer =
      `Tiada masjid dalam 15 minit berjalan kaki dari Stesen ${trx?.name ?? 'Tun Razak Exchange (TRX)'} dalam senarai ini` +
      (trxSurau.length ? `, cuma surau seperti ${trxSurau.join(' dan ')} untuk solat fardu` : '') +
      '. Untuk solat Jumaat, ' +
      (alt
        ? `${alt.p.name} paling hampir dalam senarai ini: ${walkPhrase(alt.s.name, alt.p)}.`
        : 'pilih masjid di stesen berhampiran dalam senarai ini.')
  }
  const inStation = Object.entries(data.stations)
    .flatMap(([, s]) =>
      s.places
        .filter((p) => p.kind === 'surau' && p.walkMin <= 2 && /\b(lrt|mrt|ktm|stesen|station|sentral)\b/i.test(p.name))
        .map((p) => `${p.name} (Stesen ${s.name})`),
    )
  const uniqueInStation = [...new Set(inStation)].slice(0, 4)
  return [
    { q: 'Masjid mana paling dekat dengan stesen TRX untuk solat Jumaat?', a: trxAnswer },
    { q: 'Turun stesen mana untuk ke Masjid Negara?', a: whichStationAnswer(data, /^masjid negara$/i, 'Masjid Negara') },
    { q: 'Turun stesen mana untuk ke Masjid Jamek Kuala Lumpur?', a: whichStationAnswer(data, /masjid jamek sultan abdul samad/i, 'Masjid Jamek Sultan Abdul Samad') },
    klccMosqueFaq(data, flags),
    {
      q: 'Ada surau di dalam stesen?',
      a: uniqueInStation.length
        ? `Ada di beberapa stesen, contohnya ${uniqueInStation.join(', ')}. Surau di dalam atau bersebelahan stesen disenaraikan bersama surau lain di bawah setiap stesen, dengan masa jalan kaki 1 hingga 2 minit.`
        : 'Sesetengah stesen ada surau di dalam atau bersebelahan stesen. Semak senarai surau di bawah setiap stesen.',
    },
    {
      q: 'Bagaimana 15 minit berjalan kaki dikira?',
      a: 'Masa dikira ikut laluan pejalan kaki sebenar dari pintu stesen, bukan jarak garis lurus, pada kadar kira-kira 75 meter seminit. Laluan yang belum pasti ditanda "anggaran", jadi semak laluan dahulu, terutama selepas gelap.',
    },
    {
      q: 'Boleh import senarai ini ke aplikasi Jejak Masjid?',
      a: flags.wishlist
        ? 'Boleh. Tekan "Import laluan ini" untuk satu laluan, atau "+ Stesen" untuk satu stesen. Senarai dibuka dalam JM Wishlist pada aplikasi Jejak Masjid, dan setiap masjid atau surau ditanda sendiri apabila anda daftar masuk di situ.'
        : 'Setiap masjid dan surau dalam senarai ini ada dalam aplikasi Jejak Masjid. Cari nama tempat itu dalam aplikasi, dan catat kunjungan anda sebagai jejak peribadi.',
    },
  ]
}

/** The small English section: one line per key central station, from the data. */
export const ENGLISH_STATIONS = ['kl-sentral', 'masjid-jamek', 'klcc', 'pasar-seni', 'bukit-bintang']
export function englishLines(data: StationPostData): EnglishLine[] {
  const min = (p: PostPlace) => `${p.estimate ? 'about ' : ''}${p.walkMin} min walk${p.exit ? ` (${p.exit.replace(/^Pintu\b/, 'Exit')})` : ''}`
  return ENGLISH_STATIONS.flatMap((slug) => {
    const s = data.stations[slug]
    if (!s || !s.places.length) return []
    const masjid = s.places.filter((p) => p.kind === 'masjid').slice(0, 2)
    const surau = s.places.find((p) => p.kind === 'surau')
    const parts: string[] = []
    if (masjid.length) parts.push(masjid.map((p) => `${p.name}, ${min(p)}`).join('; '))
    else parts.push('no mosque within a 15-minute walk')
    if (surau) parts.push(`nearest surau (prayer room): ${surau.name}, ${min(surau)}`)
    return [{ station: s.name, text: `${parts.join('. ')}.` }]
  })
}

export function stationPostView(data: StationPostData, flags: BlogFlags): StationPostView {
  const lines = data.lines.map((l): ViewLine => {
    const stationViews = l.stations.map((slug) => stationView(slug, data.stations[slug], flags, l.code))
    const kinds = (k: PlaceKind) =>
      new Set(l.stations.flatMap((slug) => data.stations[slug].places.filter((p) => p.kind === k).map((p) => p.slug ?? `${slug}:${p.name}`))).size
    const withPlaces = stationViews.filter((s) => s.total > 0).length
    return {
      ...l,
      heading: lineHeading(l),
      anchor: lineAnchor(l.code),
      onColour: onColour(l.colour),
      ink: inkColour(l.colour),
      masjid: kinds('masjid'),
      surau: kinds('surau'),
      withPlaces,
      stationViews,
      lineHref: flags.stationPages ? `/laluan/${l.code.toLowerCase()}` : null,
      importHref: flags.wishlist && withPlaces ? `/wishlist/laluan/${l.code.toLowerCase()}` : null,
    }
  })
  return {
    updated: data.updated,
    updatedLabel: formatMalayDate(data.updated),
    provisional: !!data.provisional,
    counts: data.counts,
    colours: Object.fromEntries(data.lines.map((l) => [l.code, l.colour])),
    lines,
    jumaat: jumaatRows(data),
    faq: faqItems(data, flags),
    english: englishLines(data),
    flags,
  }
}

// ---------- JSON-LD ----------

const publisher = {
  '@type': 'Organization',
  '@id': `${SITE.url}/#organization`,
  name: SITE.name,
  url: SITE.url,
  logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') },
}

/**
 * What the JSON-LD needs, and nothing else: it travels in the route's loader data (head() runs on the client too), so it
 * stays small. Per line: anchor, heading and [station name, station page or null] in line order, for stations with at
 * least one place.
 */
export type StationPostLd = {
  updated: string
  lines: Array<{ anchor: string; heading: string; stations: Array<[string, string | null]> }>
  faq: FaqItem[]
}

export function stationPostLd(view: StationPostView): StationPostLd {
  return {
    updated: view.updated,
    lines: view.lines.map((l) => ({
      anchor: l.anchor,
      heading: l.heading,
      // Stations with nothing within 15 minutes stay on the page (greyed) but are left out of the list.
      stations: l.stationViews.filter((s) => s.total > 0).map((s): [string, string | null] => [s.name, s.stationHref]),
    })),
    faq: view.faq,
  }
}

/**
 * BlogPosting + BreadcrumbList + one ItemList per line (+ FAQPage), in one @graph. List items are name + url only
 * (url when station pages are on), which keeps the script small.
 */
export function stationPostJsonLd(meta: BlogMeta, ld: StationPostLd) {
  const url = absoluteUrl(blogPostPath(meta.slug))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        headline: meta.title,
        description: meta.description,
        inLanguage: 'ms',
        datePublished: meta.datePublished,
        dateModified: ld.updated,
        url,
        mainEntityOfPage: { '@type': 'WebPage', '@id': url },
        image: absoluteUrl(SITE.ogImage),
        author: publisher,
        publisher,
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: SITE.name, item: SITE.url },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: absoluteUrl(BLOG_PATH) },
          { '@type': 'ListItem', position: 3, name: meta.title, item: url },
        ],
      },
      ...ld.lines.map((l) => ({
        '@type': 'ItemList',
        '@id': `${url}#${l.anchor}`,
        name: l.heading,
        numberOfItems: l.stations.length,
        itemListElement: l.stations.map(([name, href], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `Stesen ${name}`,
          ...(href ? { url: absoluteUrl(href) } : {}),
        })),
      })),
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: ld.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  }
}
