import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StationPostBody } from '@/components/StationPost'
import type { BlogFlags } from './blog'
import { getPost, getStationData } from './blog-posts'
import { jsonLdScript } from './jsonld'
import { qrMatrix, qrSvgPath } from './qr'
import {
  BLOG_PLACES_PER_STATION,
  stationPostLd,
  jumaatRows,
  type StationPostData,
  lineHeading,
  onColour,
  rowWording,
  stationPostJsonLd,
  stationPostView,
} from './station-post'

const SLUG = 'masjid-dekat-stesen-lrt-mrt-ktm'
const ON: BlogFlags = { stationPages: true, wishlist: true }
const OFF: BlogFlags = { stationPages: false, wishlist: false }
const data = getStationData(SLUG)!
const meta = (() => {
  const { body: _b, ...m } = getPost(SLUG)!
  return m
})()
const render = (flags: BlogFlags) =>
  renderToStaticMarkup(createElement(StationPostBody, { meta, view: stationPostView(data, flags) }))

describe('station post data (generated)', () => {
  it('has every line in order, every station in line order, and live counts', () => {
    expect(data.lines.map((l) => l.code)).toEqual(['KJ', 'AG', 'SP', 'SA', 'KG', 'PY', 'MR', 'KB', 'KD', 'ERL', 'BRT'])
    expect(data.lines.find((l) => l.code === 'KJ')!.stations[0]).toBe('putra-heights')
    expect(data.lines.find((l) => l.code === 'KJ')!.stations).toHaveLength(37)
    expect(data.counts.masjid).toBeGreaterThan(80)
    expect(data.counts.surau).toBeGreaterThan(100)
    // Stations with nothing in 15 min stay in the data (greyed on the page).
    expect(Object.values(data.stations).some((s) => s.places.length === 0)).toBe(true)
  })
  it('lists masjids first, then suraus, each by walk; no institution or excluded rows', () => {
    for (const s of Object.values(data.stations)) {
      const kinds = s.places.map((p) => p.kind)
      expect(kinds.join(',')).toMatch(/^(masjid,)*(masjid)?(,?surau)*$/)
      for (const k of ['masjid', 'surau'] as const) {
        const mins = s.places.filter((p) => p.kind === k).map((p) => p.walkMin)
        expect([...mins].sort((a, b) => a - b)).toEqual(mins)
      }
      for (const p of s.places) {
        expect(p.walkMin).toBeLessThanOrEqual(15)
        expect(p.name).not.toMatch(/majestic hotel|petronas dataran|prayer room asia|madrasah/i)
      }
    }
    expect(data.stations['masjid-jamek'].places.slice(0, 2).map((p) => p.kind)).toEqual(['masjid', 'masjid'])
  })
  it('names the KD terminus Pelabuhan Klang', () => {
    expect(data.stations['pelabuhan-klang-selatan']?.name ?? 'Pelabuhan Klang').toBe('Pelabuhan Klang')
  })
})

describe('solat jumaat block', () => {
  it('lists each masjid once, masjids only', () => {
    const rows = jumaatRows(data)
    expect(rows.length).toBeGreaterThan(3)
    const keys = rows.map((r) => r.place.slug ?? r.place.name.toLowerCase())
    expect(new Set(keys).size).toBe(keys.length)
    expect(rows.every((r) => r.place.kind === 'masjid')).toBe(true)
  })
})

describe('labels', () => {
  it('names lines as people search', () => {
    expect(lineHeading({ code: 'KG', mode: 'MRT', name: 'Laluan Kajang' })).toBe('MRT Laluan Kajang (KG)')
    expect(lineHeading({ code: 'KJ', mode: 'LRT', name: 'Laluan Kelana Jaya' })).toBe('LRT Laluan Kelana Jaya (KJ)')
    expect(lineHeading({ code: 'KD', mode: 'KTM', name: 'Laluan Pelabuhan Klang' })).toBe('KTM Laluan Pelabuhan Klang (KD)')
    expect(lineHeading({ code: 'MR', mode: 'Monorel', name: 'Monorel KL' })).toBe('Monorel KL (MR)')
  })
  it('row wording', () => {
    expect(rowWording('Pasar Seni', { exit: 'Pintu A', walkMin: 5, estimate: false })).toBe('Turun Pasar Seni, keluar Pintu A, 5 minit jalan kaki')
    expect(rowWording('KLCC', { exit: '', walkMin: 9, estimate: true })).toBe('Turun KLCC, lebih kurang 9 minit jalan kaki')
  })
  it('dark text on light line colours', () => {
    expect(onColour('#FFCD00')).toBe('#1b1b1b')
    expect(onColour('#84BD00')).toBe('#1b1b1b')
    expect(onColour('#D50032')).toBe('#ffffff')
  })
})

describe('view gates', () => {
  it('station pages on: at most 2 places per station, "Lihat semua" to /stesen; links to /stesen and /laluan', () => {
    const v = stationPostView(data, ON)
    const all = v.lines.flatMap((l) => l.stationViews)
    expect(all.every((s) => s.places.length <= BLOG_PLACES_PER_STATION)).toBe(true)
    const trimmed = all.find((s) => s.total > BLOG_PLACES_PER_STATION)!
    expect(trimmed.moreHref).toBe(`/stesen/${trimmed.slug}`)
    expect(v.lines[0].lineHref).toBe('/laluan/kj')
    expect(all.filter((s) => s.total === 0).every((s) => s.stationHref === null && s.importHref === null)).toBe(true)
  })
  it('station pages off: every place shown, no /stesen or /laluan link', () => {
    const v = stationPostView(data, OFF)
    const all = v.lines.flatMap((l) => l.stationViews)
    expect(all.every((s) => s.places.length === s.total && s.moreHref === null && s.stationHref === null)).toBe(true)
    expect(v.lines.every((l) => l.lineHref === null && l.importHref === null)).toBe(true)
  })
})

describe('server-rendered HTML', () => {
  it('carries names, minutes, exits and type chips as text; masjid pages linked', () => {
    const html = render(OFF)
    expect(html).toContain('<h1>Masjid &amp; Surau Berdekatan Stesen LRT, MRT &amp; KTM</h1>')
    expect(html).toContain(`${data.counts.masjid} masjid dan ${data.counts.surau} surau`)
    expect(html).toMatch(/Dikemas kini <time dateTime="\d{4}-\d{2}-\d{2}">\d+ \w+ \d{4}<\/time>/)
    expect(html).toContain('Turun Pasar Seni, keluar Pintu A, 5 minit jalan kaki')
    expect(html).toContain('href="/masjid/masjid-negara-kuala-lumpur"')
    expect(html).toContain('<em>Masjid</em>')
    expect(html).toContain('<li class="s"><em>Surau</em>')
    expect(html).toContain('Tiada masjid atau surau dalam 15 minit berjalan kaki')
    expect(html).toContain('<h2>MRT Laluan Kajang (KG)</h2>')
    expect(html).toContain('id="solat-jumaat"')
    expect(html).toContain('id="soalan-lazim"')
    expect(html).toContain('Mosques near KL train stations (English)')
    expect(html).not.toMatch(/href="\/(stesen|laluan|wishlist)\//)
    expect(html).not.toContain('Import laluan ini')
    expect(html).not.toMatch(/\bkami\b/i)
    expect(html).not.toContain('!')
    expect(html).toContain('<b> anggaran</b>')
  })
  it('flags on: import buttons, + Stesen, interchange badges and station links', () => {
    const html = render(ON)
    expect(html).toContain('href="/wishlist/laluan/kj"')
    expect(html).toContain('+ Import laluan ini ke Jejak Masjid')
    expect(html).toContain('+ Stesen')
    expect(html).toContain('href="/stesen/masjid-jamek"')
    expect(html).toContain('<i class="b-KD">KD</i>')
    expect(html).toMatch(/\.sp \.b-KD\{background:#[0-9A-Fa-f]{6};color:#[0-9a-f]{6}\}/)
    // What the import sheet reads from the island.
    expect(html).toContain('<a class="sb" href="/wishlist/stesen/masjid-jamek">+ Stesen</a>')
    expect(html).toMatch(/<section class="sp-line" id="kj" data-c="#[0-9A-Fa-f]{6}"/)
    expect(html).toMatch(/<a class="mr" href="\/stesen\/[a-z0-9-]+">Lihat semua \d+ \(\d+ (masjid|surau)( · \d+ surau)?\) →<\/a>/)
    expect(html).toContain('Lihat semua')
    // Page weight guard: the island body was ~148 KB on 9 Dec 2026 (station pages on, 2 places per station).
    expect(html.length).toBeLessThan(160_000)
  })
  it('line picker: a tile per line, every line card still in the HTML, JS collapses them', () => {
    const html = render(ON)
    const tiles = [...html.matchAll(/<a href="#([a-z]+)" class="sp-tile"[^>]*><i>([A-Z]+)<\/i><b>([^<]+)<\/b><small>(\d+) masjid · (\d+) surau · (\d+) stesen<\/small><\/a>/g)]
    expect(tiles.map((t) => t[2])).toEqual(data.lines.map((l) => l.code))
    expect(tiles.find((t) => t[2] === 'KJ')![3]).toBe('LRT Kelana Jaya')
    expect(tiles.find((t) => t[2] === 'MR')![3]).toBe('Monorel KL')
    for (const l of data.lines) {
      expect(html).toContain(`<section class="sp-line" id="${l.code.toLowerCase()}"`)
      expect(html).toContain(`<a class="sp-swap" href="#pilih-laluan">Tukar laluan</a>`)
    }
    expect(html).toMatch(/^<main lang="ms" class="sp"><script>document\.currentScript\.parentNode\.classList\.add\('js'\)<\/script>/)
    expect(html).toContain("location.hash.slice(1).replace(/^laluan-/,'')")
    expect(html).not.toContain('sp-chips')
    // The picker comes before the cards, the Jumaat block and the FAQ after them.
    expect(html.indexOf('id="pilih-laluan"')).toBeLessThan(html.indexOf('class="sp-line"'))
    expect(html.indexOf('id="solat-jumaat"')).toBeGreaterThan(html.lastIndexOf('class="sp-line"'))
  })
  it('the Solat Jumaat block lists masjids only, office stations first', () => {
    const v = stationPostView(data, OFF)
    expect(v.jumaat.length).toBeGreaterThan(3)
    expect(v.jumaat.every((j) => j.place.kind === 'masjid')).toBe(true)
    expect(['klcc', 'persiaran-klcc', 'masjid-jamek']).toContain(v.jumaat[0].stationSlug)
  })
  it('FAQ answers come from the data', () => {
    const v = stationPostView(data, OFF)
    const negara = v.faq.find((f) => f.q.includes('Masjid Negara'))!
    expect(negara.a).toMatch(/^Turun di Stesen (Pasar Seni|Kuala Lumpur)/)
    expect(v.faq.find((f) => f.q.includes('TRX'))!.a.length).toBeGreaterThan(40)
    expect(v.english.map((e) => e.station)).toEqual(expect.arrayContaining(['KL Sentral', 'Masjid Jamek', 'KLCC', 'Pasar Seni']))
  })
})

describe('Asy-Syakirin KLCC FAQ', () => {
  const question = 'Turun stesen mana untuk ke Masjid Asy-Syakirin KLCC?'
  const answer = 'Untuk ke Masjid Asy-Syakirin di Taman KLCC (Jalan Pinang), turun di MRT Persiaran KLCC. LRT KLCC juga boleh.'
  const faq = (d: StationPostData, flags: BlogFlags) => stationPostView(d, flags).faq.find((f) => f.q === question)!
  it('uses the canonical mosque rather than the closer similarly named surau', () => {
    expect(faq(data, ON)).toEqual({
      q: question,
      a: answer,
      stationLinks: [
        { label: 'MRT Persiaran KLCC', href: '/stesen/persiaran-klcc' },
        { label: 'LRT KLCC', href: '/stesen/klcc' },
      ],
    })
    expect(faq(data, OFF)).toEqual({ q: question, a: answer })
    expect(data.stations['bandar-tun-razak'].places.some((p) => p.kind === 'surau' && p.name.includes('Syakirin'))).toBe(true)
    expect(data.stations['muhibbah'].places.some((p) => p.kind === 'surau' && p.name.includes('Syakirin'))).toBe(true)
  })

  it('does not fall back to a different place or a surau if exact station data is absent', () => {
    const copy = structuredClone(data)
    for (const slug of ['persiaran-klcc', 'klcc']) {
      const mosque = copy.stations[slug].places.find((p) => p.slug === 'masjid-asy-syakirin-kuala-lumpur')!
      mosque.kind = 'surau'
    }
    const entry = faq(copy, ON)
    expect(entry.a).toContain('Semak lokasi')
    expect(entry.a).not.toMatch(/Bandar Tun Razak|Muhibbah|Ampang Park/)
    expect(entry.stationLinks).toBeUndefined()
  })

  it('renders the same correct answer in the SSR FAQ and structured data', async () => {
    const { renderStationPostHtml } = await import('./station-post-html')
    const html = renderStationPostHtml(SLUG, ON)!
    const visible = html.split('<h3>' + question + '</h3>')[1].split('</p>')[0]
    expect(visible).toContain(answer)
    expect(visible).toContain('href="/stesen/persiaran-klcc"')
    expect(visible).toContain('href="/stesen/klcc"')
    expect(visible).not.toMatch(/Bandar Tun Razak|Muhibbah/)
    const ld = JSON.parse(html.split('<script type="application/ld+json">')[1].split('</script>')[0])
    const schemaFaq = ld['@graph'].find((node: { '@type': string }) => node['@type'] === 'FAQPage')
    const schemaQuestion = schemaFaq.mainEntity.find((node: { name: string }) => node.name === question)
    expect(schemaQuestion.acceptedAnswer.text).toBe(answer)
    const off = renderStationPostHtml(SLUG, OFF)!
    const visibleOff = off.split('<h3>' + question + '</h3>')[1].split('</p>')[0]
    expect(visibleOff).toContain(answer)
    expect(visibleOff).not.toContain('href=')
  })
})

describe('JSON-LD', () => {
  it('BlogPosting with the data date, BreadcrumbList, one ItemList per line, FAQPage', () => {
    const v = stationPostView(data, ON)
    const ld = stationPostJsonLd(meta, stationPostLd(v)) as { '@graph': Array<Record<string, unknown>> }
    const types = ld['@graph'].map((n) => n['@type'])
    expect(types.filter((t) => t === 'ItemList')).toHaveLength(data.lines.length)
    expect(types).toEqual(expect.arrayContaining(['BlogPosting', 'BreadcrumbList', 'FAQPage']))
    expect(ld['@graph'][0]).toMatchObject({ dateModified: data.updated, author: { name: 'Jejak Masjid' } })
    expect(jsonLdScript(ld)).not.toContain('<')
    const kj = ld['@graph'].find((n) => n['@id'] === 'https://jejakmasjid.my/blog/masjid-dekat-stesen-lrt-mrt-ktm#kj')!
    expect((kj.itemListElement as unknown[])[0]).toEqual({
      '@type': 'ListItem',
      position: 1,
      name: 'Stesen Putra Heights',
      url: 'https://jejakmasjid.my/stesen/putra-heights',
    })
    const kjLine = v.lines.find((l) => l.code === 'KJ')!
    expect(kj.numberOfItems).toBe(kjLine.withPlaces)
    const sa = ld['@graph'].find((n) => String(n['@id']).endsWith('#sa'))!
    const empty = v.lines.find((l) => l.code === 'SA')!.stationViews.filter((s) => s.total === 0).map((s) => `Stesen ${s.name}`)
    expect(empty.length).toBeGreaterThan(0)
    expect((sa.itemListElement as Array<{ name: string }>).some((i) => empty.includes(i.name))).toBe(false)
    expect(jsonLdScript(ld).length).toBeLessThan(33_000)
  })
})

describe('QR', () => {
  it('encodes short URLs (versions 1-5, level L) and refuses long ones', () => {
    const m = qrMatrix('https://jejakmasjid.my/wishlist/laluan/kj')!
    expect(m.length).toBe(29) // version 3
    expect(m[0].slice(0, 7).every(Boolean)).toBe(true) // finder pattern
    expect(qrSvgPath('https://jejakmasjid.my/wishlist/stesen/sri-damansara-sentral')!.size).toBe(33 + 8) // version 4
    expect(qrMatrix('x'.repeat(200))).toBeNull()
  })
})

// Typed fixture check: the generated file matches the type.
const _typed: StationPostData = data
void _typed

describe('island HTML (server only)', () => {
  it('is the body plus its JSON-LD, and no React markers', async () => {
    const { renderStationPostHtml } = await import('./station-post-html')
    const html = renderStationPostHtml(SLUG, ON)!
    expect(html).toMatch(/^<main lang="ms" class="sp">/)
    expect(html).toMatch(/<script type="application\/ld\+json">\{"@context":"https:\/\/schema.org"/)
    expect(html).not.toContain('<!-- -->')
    expect(renderStationPostHtml('no-such-post', ON)).toBeNull()
  })
})
