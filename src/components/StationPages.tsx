import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowDownUp } from 'lucide-react'
import './rail-detail.css'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import PageLayout from '@/components/PageLayout'
import { Container } from '@/components/ui/Section'
import MapEmbed from '@/components/masjid/MapEmbed'
import PrayerTimes from '@/components/masjid/PrayerTimes'
import {
  type LinePage,
  type LineRef,
  type NearestStation,
  type StationPage,
  type StationPlace,
  distanceLabel,
  isEstimate,
  lineDisplayName,
  linePath,
  lineTitle,
  nearestWalkLabel,
  placeArea,
  placeCounts,
  placeHoldsJumaat,
  placeKind,
  stationLabel,
  stationPath,
  stationTitle,
  walkLabel,
} from '@/lib/stations'

/**
 * JM-005 station (`/stesen/<slug>`) and line (`/laluan/<code>`) pages, plus the "Stesen terdekat" block on the masjid
 * page. Malay copy, calm (BRAND.md). Owner, 9 Dec 2026: masjid and surau; a Masjid section, then a Surau section, each
 * row with a type chip ("mini surau" shows as Surau).
 */

function GuideLink() {
  return <a className="rg-back" href="/panduan-tren"><ArrowLeft size={18} aria-hidden /> Panduan tren</a>
}

function LineChip({ line }: { line: LineRef }) {
  return (
    <a href={linePath(line.code)} className="m-tag inline-flex items-center gap-1.5 hover:underline">
      <span
        aria-hidden
        className="inline-block size-2.5 rounded-full"
        style={{ background: line.colour ?? 'currentColor' }}
      />
      {lineDisplayName(line.name)}
    </a>
  )
}

function Estimate() {
  return (
    <span
      className="ml-1.5 inline-block rounded-full border border-border px-2 py-px text-[0.72rem] font-semibold text-muted-foreground"
      title="Masa berjalan ini belum disemak. Laluan sebenar mungkin lebih jauh."
    >
      anggaran
    </span>
  )
}

/**
 * One row: type chip, name, area, exit + walk time (with "anggaran" when confidence=check), Jumaat. Terse markup with
 * `.sx-r` CSS (styles.css): a line page repeats it a few hundred times.
 */
function PlaceRow({ p }: { p: StationPlace }) {
  const area = placeArea(p)
  const jumaat = placeHoldsJumaat(p)
  const masjid = placeKind(p) === 'masjid'
  return (
    <li className="sx-r">
      <p>
        <em className={masjid ? undefined : 's'}>{masjid ? 'Masjid' : 'Surau'}</em>
        {p.slug ? <a href={`/masjid/${p.slug}`}>{p.name}</a> : p.name}
      </p>
      <p className="w">
        {walkLabel(p)}
        <span> · {distanceLabel(p.walkM)}</span>
        {isEstimate(p) && <b title="Masa berjalan ini belum disemak. Laluan sebenar mungkin lebih jauh.">anggaran</b>}
      </p>
      <p className="a">
        {area ? `${area} · ` : ''}Solat Jumaat: {jumaat ? 'Ya' : 'Tidak'}
      </p>
    </li>
  )
}

function SourceNote({ attribution }: { attribution: string }) {
  return (
    <p className="text-[0.8rem] leading-relaxed text-muted-foreground">
      Masa berjalan kaki dikira dari pintu masuk stesen mengikut laluan pejalan kaki, kira-kira 75 m seminit.
      &ldquo;anggaran&rdquo; bermaksud laluan itu belum disemak. {attribution}. Laluan pejalan kaki © penyumbang
      OpenStreetMap.
    </p>
  )
}

function WishlistLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      className="jm-press inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-2.5 font-display font-extrabold text-primary-foreground transition-colors hover:bg-primary-strong"
    >
      Simpan ke JM Wishlist
    </a>
  )
}

export function StationPageView({
  page,
  prayers,
  mapKey,
  wishlist = false,
}: {
  page: StationPage
  prayers: Record<string, string> | null
  mapKey: string | null
  wishlist?: boolean
}) {
  const s = page.station
  const n = page.places.length
  const [filter, setFilter] = useState('Semua')
  const places = page.places.filter((p) =>
    filter === 'Semua' || (filter === 'Solat Jumaat' ? placeHoldsJumaat(p) : placeKind(p) === filter.toLowerCase()),
  )
  const masjids = places.filter((p) => placeKind(p) === 'masjid')
  const suraus = places.filter((p) => placeKind(p) === 'surau')
  return (
    <>
      <Header />
      <main lang="ms" className="rg-detail">
        <Container className="max-w-3xl pt-6 pb-14">
          <GuideLink />
          {s.lines.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {s.lines.map((l) => (
                <LineChip key={l.code} line={l} />
              ))}
            </div>
          )}
          <h1 className="mt-3 mb-2 text-[2rem] leading-[1.1] text-primary text-balance lg:text-[2.6rem]">
            {stationTitle(s)}
          </h1>
          <p className="text-muted-foreground">
            {n
              ? `${placeCounts(page.places)} dalam 15 minit berjalan kaki dari ${stationLabel(s)}, yang paling dekat dahulu.`
              : `Belum ada masjid atau surau dalam 15 minit berjalan kaki dari ${stationLabel(s)}.`}
          </p>

          <div className="mt-6 grid gap-7">
            <MapEmbed mapKey={mapKey} lat={s.lat} lng={s.lng} name={stationLabel(s)} />

            {n > 1 && (
              <div className="rg-filter" role="group" aria-label="Tapis tempat solat">
                {['Semua', 'Solat Jumaat', 'Masjid', 'Surau'].map((label) => (
                  <button key={label} type="button" aria-pressed={filter === label} onClick={() => setFilter(label)}>
                    {label}
                  </button>
                ))}
                <p role="status" className={places.length ? 'sr-only' : ''}>
                  {places.length ? placeCounts(places) : 'Tiada tempat yang sepadan. Cuba pilihan lain.'}
                </p>
              </div>
            )}

            {masjids.length > 0 && (
              <section aria-labelledby="station-masjid">
                <h2 id="station-masjid" className="m-h2">
                  Masjid berhampiran
                </h2>
                <ol className="m-0 grid list-none gap-2 p-0">
                  {masjids.map((p, i) => (
                    <PlaceRow key={`${p.slug ?? p.name}-${i}`} p={p} />
                  ))}
                </ol>
              </section>
            )}

            {suraus.length > 0 && (
              <section aria-labelledby="station-surau">
                <h2 id="station-surau" className="m-h2">
                  Surau berhampiran
                </h2>
                <ol className="m-0 grid list-none gap-2 p-0">
                  {suraus.map((p, i) => (
                    <PlaceRow key={`${p.slug ?? p.name}-${i}`} p={p} />
                  ))}
                </ol>
              </section>
            )}

            {wishlist && n > 0 && (
              <div>
                <WishlistLink href={`/wishlist/stesen/${s.slug}`} />
              </div>
            )}

            {prayers && <PrayerTimes prayers={prayers} title="Waktu solat hari ini" />}

            {s.lines.length > 0 && (
              <section aria-labelledby="station-lines">
                <h2 id="station-lines" className="m-h2">
                  Masjid dan surau sepanjang laluan
                </h2>
                <ul className="m-0 grid list-none gap-1.5 p-0">
                  {s.lines.map((l) => (
                    <li key={l.code}>
                      <a href={linePath(l.code)} className="font-semibold text-foreground underline">
                        {lineTitle(l)}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <SourceNote attribution={page.attribution} />
          </div>
        </Container>
      </main>
      <Footer />
    </>
  )
}

const LINE_BODY_ID = 'lp-body'

/**
 * The line page's content, rendered once on the server as a static island (`lib/line-page-html.ts`): a long line has a
 * few hundred rows, and as React-hydrated content they were sent twice (markup + loader data, ~270 KB for KJ).
 */
export function LinePageBody({ page, wishlist = false }: { page: LinePage; wishlist?: boolean }) {
  const l = page.line
  const withPlaces = page.stations.filter((s) => s.places.length > 0).length
  return (
    <main lang="ms">
      <Container className="max-w-3xl pt-6 pb-14">
        <GuideLink />
        <span className="m-tag inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: l.colour ?? 'currentColor' }} />
          {lineDisplayName(l.name)}
        </span>
        <h1 className="mt-3 mb-2 text-[2rem] leading-[1.1] text-primary text-balance lg:text-[2.6rem]">{lineTitle(l)}</h1>
        <p className="text-muted-foreground">
          {page.stations.length} stesen, mengikut susunan laluan. {withPlaces} daripadanya ada masjid atau surau dalam 15
          minit berjalan kaki.
        </p>
        {wishlist && withPlaces > 0 && (
          <div className="mt-6">
            <WishlistLink href={`/wishlist/laluan/${l.code.toLowerCase()}`} />
          </div>
        )}

        <button type="button" className="rg-reverse" hidden aria-pressed="false">
          <ArrowDownUp size={18} aria-hidden /> Tukar arah
        </button>
        <ol className="sx-st" style={{ ['--lc' as string]: l.colour ?? 'var(--color-border)' }}>
          {page.stations.map((s) => (
            <li key={s.slug}>
              <h2>{s.places.length ? <a href={stationPath(s.slug)}>{stationLabel(s)}</a> : stationLabel(s)}</h2>
              {s.places.length ? (
                <ol>
                  {s.places.map((p, i) => (
                    <PlaceRow key={`${p.slug ?? p.name}-${i}`} p={p} />
                  ))}
                </ol>
              ) : (
                <p>Tiada masjid atau surau dalam 15 minit berjalan kaki.</p>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-10">
          <SourceNote attribution={page.attribution} />
        </div>
      </Container>
    </main>
  )
}

/** /laluan/<code>: chrome around the static island (server HTML on first load, loader HTML on client navigation). */
export function LinePageView({ html }: { html: string | null }) {
  const [body] = useState(
    () => html ?? (typeof document !== 'undefined' ? document.getElementById(LINE_BODY_ID)?.innerHTML : null) ?? '',
  )
  // The line list is a static island. Move its existing nodes so keyboard order follows the visible direction.
  const island = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const button = island.current?.querySelector<HTMLButtonElement>('.rg-reverse')
    const list = island.current?.querySelector<HTMLOListElement>('.sx-st')
    if (!button || !list || list.children.length < 2) return
    const reverse = () => {
      list.append(...Array.from(list.children).reverse())
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'))
    }
    button.hidden = false
    button.addEventListener('click', reverse)
    return () => button.removeEventListener('click', reverse)
  }, [body])
  return (
    <>
      <Header />
      <div ref={island} id={LINE_BODY_ID} className="rg-detail" suppressHydrationWarning dangerouslySetInnerHTML={{ __html: body }} />
      <Footer />
    </>
  )
}

/** "Stesen terdekat" on the masjid page. Rendered only when the payload carries `nearestStations` and the web flag is on. */
export function NearestStationsBlock({ stations }: { stations: NearestStation[] }) {
  if (!stations.length) return null
  return (
    <section aria-labelledby="nearest-stations" lang="ms">
      <h2 id="nearest-stations" className="m-h2">
        Stesen terdekat
      </h2>
      <ul className="m-0 grid list-none gap-2 p-0">
        {stations.map((s) => (
          <li key={s.slug}>
            <a href={stationPath(s.slug)} className="font-semibold text-foreground underline">
              {stationLabel(s)}
            </a>
            <span className="text-sm text-muted-foreground">, {nearestWalkLabel(s)}</span>
            {isEstimate(s) && <Estimate />}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function MissingStation() {
  return (
    <PageLayout title="Halaman ini tiada">
      <a href="/">Kembali ke laman utama</a>
    </PageLayout>
  )
}
