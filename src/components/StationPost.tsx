import { type MouseEvent, useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { createIsomorphicFn } from '@tanstack/react-start'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { BLOG_PATH, type BlogFlags, type BlogMeta } from '@/lib/blog'
import { qrSvgPath } from '@/lib/qr'
import { APP_STORE_URL, PLAY_STORE_URL, absoluteUrl } from '@/lib/site'
import { type StationPostView, type ViewLine, type ViewPlace, type ViewStation, kindLabel, lineShortName, onColour } from '@/lib/station-post'
import { renderStationPostHtml } from '@/lib/station-post-html'

/**
 * JM-006 blog post "Masjid & Surau Berdekatan Stesen", design A (sketch 096, owner 9 Dec 2026): line cards in official
 * colours, every station in line order (empty ones greyed), interchange line-code badges, masjids first then suraus with a
 * type chip, "Import laluan ini" / "+ Stesen" opening the import sheet. Every name, minute and exit is server-rendered
 * text. Import buttons exist only when WISHLIST_APP_LINKS is on (`importHref` set by the view).
 *
 * Page weight: the body is a static island. The server renders it to HTML once and the client never receives the station
 * data. On hydration the island keeps the server DOM (its innerHTML is read back, so React sees the same string); on a
 * client-side navigation the loader fetches the same HTML from the server. Import links carry what the sheet needs
 * (`data-s`, plus the line card's `data-c`) and one delegated click handler opens the sheet. Markup inside the island is
 * terse on purpose (short class names, CSS for the walk pill suffix) because rows repeat ~430 times.
 *
 * Line picker (owner 9 Dec 2026): the first screen is the header, the counts and a wrapping grid of line tiles. Every
 * line card stays in the HTML (Google reads them all, and without JS every card shows and the tiles are plain anchors);
 * an inline script marks <main> with `js` before first paint and CSS then shows only the open card (`.on`). Tapping a
 * tile opens that card below the picker, closes the others and sets the hash with replaceState, so #kj deep links work.
 * Each open card has a sticky "Tukar laluan" pill back to the picker.
 */

export type Sheet = { title: string; sub: string; href: string; colour: string; code: string }

const BODY_ID = 'sp-body'
const PICKER_ID = 'pilih-laluan'

/** Runs before first paint (first child of <main>): with JS only the open line card shows. */
const JS_ON = "document.currentScript.parentNode.classList.add('js')"
/** Runs right after the cards: opens the #kj (or old #laluan-kj) line before paint, so the browser can scroll to it. */
const OPEN_FROM_HASH =
  "(function(){var c=location.hash.slice(1).replace(/^laluan-/,'').toLowerCase(),s=c&&document.getElementById(c);" +
  "if(s&&s.classList.contains('sp-line')){s.classList.add('on');var t=document.querySelector('.sp-tile[href=\"#'+c+'\"]');if(t)t.classList.add('on')}})()"

/** Open one line card (closing any other) and mark its tile. Returns the card, or null for an unknown code. */
function openLine(root: HTMLElement, code: string): HTMLElement | null {
  const sec = code ? root.ownerDocument.getElementById(code) : null
  if (!sec || !sec.classList.contains('sp-line') || !root.contains(sec)) return null
  for (const el of root.querySelectorAll('.sp-line.on, .sp-tile.on')) {
    el.classList.remove('on')
    el.removeAttribute('aria-current')
  }
  sec.classList.add('on')
  const tile = root.querySelector(`.sp-tile[href="#${code}"]`)
  tile?.classList.add('on')
  tile?.setAttribute('aria-current', 'true')
  return sec
}
const hashCode = () => location.hash.slice(1).replace(/^laluan-/, '').toLowerCase()
const scrollBehavior = (): ScrollBehavior => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth')

function Badge({ code }: { code: string }) {
  return <i className={`b-${code}`}>{code}</i>
}

function Place({ p }: { p: ViewPlace }) {
  const cls = [p.kind === 'surau' && 's', p.estimate && 'e'].filter(Boolean).join(' ')
  return (
    <li className={cls || undefined}>
      <em>{kindLabel(p.kind)}</em>
      {p.href ? <a href={p.href}>{p.name}</a> : <span>{p.name}</span>}
      <i>{p.walkMin}</i>
      <p>
        {p.wording}
        {p.estimate && <b> anggaran</b>}
      </p>
    </li>
  )
}

const countLabel = (s: { masjid: number; surau: number }) =>
  [s.masjid && `${s.masjid} masjid`, s.surau && `${s.surau} surau`].filter(Boolean).join(' · ')

function StationRow({ s }: { s: ViewStation }) {
  const empty = s.total === 0
  const cls = [empty && 'e', s.interchanges.length > 0 && 'x'].filter(Boolean).join(' ')
  const count = countLabel(s)
  return (
    <li className={cls || undefined}>
      <h3>{s.stationHref ? <a href={s.stationHref}>{s.name}</a> : s.name}</h3>
      {s.interchanges.length > 0 && (
        <span className="sp-xl" aria-label={`Pertukaran ke ${s.interchanges.join(', ')}`}>
          {s.interchanges.map((c) => (
            <Badge key={c} code={c} />
          ))}
        </span>
      )}
      {s.importHref && (
        <a className="sb" href={s.importHref}>
          + Stesen
        </a>
      )}
      {empty ? (
        <p>Tiada masjid atau surau dalam 15 minit berjalan kaki</p>
      ) : (
        <ul>
          {s.places.map((p, i) => (
            <Place key={`${p.slug ?? p.name}-${i}`} p={p} />
          ))}
        </ul>
      )}
      {!empty && s.moreHref && (
        <a className="mr" href={s.moreHref}>
          Lihat semua {s.total} ({count}) →
        </a>
      )}
    </li>
  )
}

function LineCard({ l }: { l: ViewLine }) {
  const meta = `${l.masjid} masjid · ${l.surau} surau · ${l.withPlaces} daripada ${l.stationViews.length} stesen`
  return (
    <section
      className="sp-line"
      id={l.anchor}
      data-c={l.colour}
      style={{ ['--c' as string]: l.colour, ['--on' as string]: l.onColour, ['--ink' as string]: l.ink }}
    >
      <div className="sp-linehead">
        <span className="sp-code" aria-hidden>
          {l.code}
        </span>
        <h2>{l.lineHref ? <a href={l.lineHref}>{l.heading}</a> : l.heading}</h2>
        <p className="sp-meta">{meta}</p>
        {l.importHref && (
          <a className="sp-btn sp-btn-import" href={l.importHref}>
            + Import laluan ini ke Jejak Masjid
          </a>
        )}
      </div>
      <ol className="sp-track">
        {l.stationViews.map((s) => (
          <StationRow key={s.slug} s={s} />
        ))}
      </ol>
      <a className="sp-swap" href={`#${PICKER_ID}`}>
        Tukar laluan
      </a>
    </section>
  )
}

/** One rule per line code for the badges, instead of an inline style on each of ~300 badges. */
export function badgeCss(colours: Record<string, string>) {
  return Object.entries(colours)
    .map(([code, c]) => `.sp .b-${code}{background:${c};color:${onColour(c)}}`)
    .join('')
}

/**
 * What the sheet shows for an import link inside the island (null when the click is not on one). Everything is read
 * from text already on the page: the line card's code, heading and "n masjid · n surau · …" line, and for a station its
 * name and either its "Lihat semua n (…)" count or the rows themselves.
 */
export function sheetFor(target: Element | null): Sheet | null {
  const a = target?.closest<HTMLAnchorElement>('a.sb, a.sp-btn-import')
  const card = a?.closest<HTMLElement>('.sp-line')
  if (!a || !card) return null
  const code = card.querySelector('.sp-code')?.textContent ?? ''
  const colour = card.dataset.c ?? '#06766F'
  const href = a.getAttribute('href') ?? ''
  if (a.classList.contains('sb')) {
    const li = a.closest('li')
    const name = li?.querySelector('h3')?.textContent ?? ''
    const more = li?.querySelector('.mr')?.textContent?.match(/\(([^)]*)\)/)?.[1]
    const rows = li ? [...li.querySelectorAll('ul > li')] : []
    const count = more ?? countLabel({ masjid: rows.filter((r) => !r.classList.contains('s')).length, surau: rows.filter((r) => r.classList.contains('s')).length })
    return { title: `Stesen ${name}`, sub: `${count} · dalam 15 minit berjalan kaki`, href, colour, code }
  }
  const sub = (card.querySelector('.sp-meta')?.textContent ?? '').split(' · ').slice(0, 2).join(' · ')
  return { title: card.querySelector('h2')?.textContent ?? '', sub, href, colour, code }
}

/** Server: render the island now. Client: nothing (the island is read back from the DOM, or came with the loader). */
const islandHtml = createIsomorphicFn()
  .server((slug: string, flags: BlogFlags): string | null => renderStationPostHtml(slug, flags))
  .client((_slug: string, _flags: BlogFlags): string | null => null)

export function StationPost({ slug, flags, html }: { slug: string; flags: BlogFlags; html?: string }) {
  const [body] = useState(
    () =>
      html ??
      islandHtml(slug, flags) ??
      (typeof document !== 'undefined' ? document.getElementById(BODY_ID)?.innerHTML : null) ??
      '',
  )
  const [sheet, setSheet] = useState<Sheet | null>(null)
  // The inline script does not run when the island arrives by client navigation, so mark <main> here too, then open
  // the line named in the hash.
  useLayoutEffect(() => {
    const main = document.querySelector<HTMLElement>(`#${BODY_ID} > main.sp`)
    if (!main) return
    main.classList.add('js')
    const fromHash = (behavior: ScrollBehavior) => {
      const sec = openLine(main, hashCode())
      if (sec) sec.scrollIntoView({ behavior, block: 'start' })
    }
    fromHash('auto')
    const onHash = () => fromHash(scrollBehavior())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [body])
  const onClick = useCallback((e: MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    const target = e.target as Element
    const main = e.currentTarget.querySelector<HTMLElement>('main.sp')
    const tile = target.closest<HTMLAnchorElement>('a.sp-tile')
    if (tile && main) {
      const code = tile.hash.slice(1)
      const sec = openLine(main, code)
      if (!sec) return
      e.preventDefault()
      // One history entry for the page, not one per tap. TanStack Router wraps history.replaceState and would re-run
      // the loader (re-fetching and re-mounting the island) on each tap, so call the unwrapped method; the router's
      // state object is kept.
      History.prototype.replaceState.call(history, history.state, '', `#${code}`)
      sec.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
      return
    }
    if (target.closest('a.sp-swap')) {
      e.preventDefault()
      document.getElementById(PICKER_ID)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
      return
    }
    const s = sheetFor(target)
    if (!s) return
    e.preventDefault()
    setSheet(s)
  }, [])
  const close = useCallback(() => setSheet(null), [])
  return (
    <>
      <Header />
      {/* Clicks are delegated to the import links (real <a href>) inside the island. */}
      <div id={BODY_ID} onClick={onClick} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: body }} />
      <Footer />
      {sheet && <ImportSheet sheet={sheet} onClose={close} />}
    </>
  )
}

function ImportSheet({ sheet, onClose }: { sheet: Sheet; onClose: () => void }) {
  const qr = qrSvgPath(absoluteUrl(sheet.href))
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="sp-sheet-wrap" role="dialog" aria-modal="true" aria-labelledby="sp-sheet-title">
      <button className="sp-scrim" aria-label="Tutup" onClick={onClose} />
      <div className="sp-sheet">
        <div className="sp-grab" aria-hidden />
        <div className="sp-ticket" style={{ background: sheet.colour, color: onColour(sheet.colour) }}>
          <h3 id="sp-sheet-title">{sheet.title}</h3>
          <p>{sheet.sub}</p>
          <span className="sp-stamp" aria-hidden>
            {sheet.code}
          </span>
        </div>
        <ol className="sp-steps">
          <li>Senarai dibuka dalam JM Wishlist pada aplikasi Jejak Masjid.</li>
          <li>Setiap masjid dan surau ditanda sendiri apabila anda daftar masuk di situ.</li>
        </ol>
        <a className="sp-btn sp-btn-primary" href={sheet.href}>
          Buka dalam Jejak Masjid
        </a>
        {qr && (
          <div className="sp-qr">
            <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label="Kod QR untuk buka senarai ini di telefon">
              <rect width={qr.size} height={qr.size} fill="#fff" />
              <path d={qr.path} fill="#172320" />
            </svg>
            <p>Di komputer? Imbas kod QR ini dengan telefon untuk buka senarai dalam Jejak Masjid.</p>
          </div>
        )}
        <p className="sp-fine">Belum ada aplikasi, atau aplikasi belum dikemas kini?</p>
        <div className="sp-stores">
          <a href={APP_STORE_URL} target="_blank" rel="noreferrer">
            <img src="/app-store-badge.svg" alt="Muat turun di App Store" height={40} width={120} />
          </a>
          <a href={PLAY_STORE_URL} target="_blank" rel="noreferrer">
            <img src="/play-store-badge.svg" alt="Dapatkan di Google Play" height={40} width={135} />
          </a>
        </div>
        <p className="sp-fine">Selepas pasang atau kemas kini, tekan semula butang di atas.</p>
        <button className="sp-close" onClick={onClose}>
          Tutup
        </button>
      </div>
    </div>
  )
}

/** The page body (no router-bound chrome), so tests can render it on its own. */
export function StationPostBody({ meta, view }: { meta: Pick<BlogMeta, 'title'>; view: StationPostView }) {
  const c = view.counts
  return (
    <main lang="ms" className="sp">
      <script dangerouslySetInnerHTML={{ __html: JS_ON }} />
      <style>{badgeCss(view.colours)}</style>
      <article>
        <header className="sp-head">
          <nav className="sp-crumb" aria-label="Breadcrumb">
            <a href="/">Jejak Masjid</a> · <a href={BLOG_PATH}>Blog</a>
          </nav>
          <h1>{meta.title}</h1>
          <p className="sp-updated">
            Dikemas kini <time dateTime={view.updated}>{view.updatedLabel}</time>
          </p>
          <div className="sp-stats">
            <div>
              <b>{c.masjid}</b>
              <span>masjid</span>
            </div>
            <div>
              <b>{c.surau}</b>
              <span>surau</span>
            </div>
            <div>
              <b>{c.stations}</b>
              <span>stesen</span>
            </div>
            <div>
              <b>{c.lines}</b>
              <span>laluan</span>
            </div>
          </div>
        </header>

        <nav className="sp-pick" id={PICKER_ID} aria-label="Pilih laluan">
          <h2>Pilih laluan</h2>
          <p className="sp-note">Ketik laluan untuk lihat stesen, masjid dan surau.</p>
          <div className="sp-tiles">
            {view.lines.map((l) => (
              <a
                key={l.code}
                href={`#${l.anchor}`}
                className="sp-tile"
                style={{ ['--c' as string]: l.colour, ['--on' as string]: l.onColour }}
              >
                <i>{l.code}</i>
                <b>{lineShortName(l)}</b>
                <small>
                  {l.masjid} masjid · {l.surau} surau · {l.stationViews.length} stesen
                </small>
              </a>
            ))}
          </div>
        </nav>

        {view.lines.map((l) => (
          <LineCard key={l.code} l={l} />
        ))}
        <script dangerouslySetInnerHTML={{ __html: OPEN_FROM_HASH }} />

        {view.jumaat.length > 0 && (
          <section className="sp-jumaat" aria-labelledby="solat-jumaat">
            <h2 id="solat-jumaat">Solat Jumaat dekat stesen</h2>
            <p className="sp-note">Masjid sahaja, bermula dengan stesen di kawasan pejabat pusat bandar.</p>
            <ul>
              {view.jumaat.map((j, i) => (
                <li key={`${j.stationSlug}-${i}`}>
                  <span className="sp-xl">
                    {j.lines.map((code) => (
                      <Badge key={code} code={code} />
                    ))}
                  </span>
                  <div>
                    {j.place.href ? (
                      <a className="sp-pname" href={j.place.href}>
                        {j.place.name}
                      </a>
                    ) : (
                      <span className="sp-pname">{j.place.name}</span>
                    )}
                    <p className="sp-wording">
                      {j.place.wording}
                      {j.place.estimate && <span className="sp-est-tag"> anggaran</span>}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="sp-prose" aria-labelledby="cara-membaca">
          <h2 id="cara-membaca">Cara membaca senarai ini</h2>
          <p>
            {c.masjid} masjid dan {c.surau} surau dalam 15 minit jalan kaki dari {c.stations} stesen LRT, MRT, KTM, Monorel,
            KLIA Transit dan BRT di Lembah Klang, disusun ikut {c.lines} laluan. Setiap stesen ada minit berjalan kaki dan pintu keluar, masjid dahulu kemudian surau. Berbuka dekat tempat kerja,
            tarawih di masjid baharu, atau Maghrib sebelum pulang.
          </p>
          <ul>
            <li>Minit berjalan kaki dikira ikut laluan pejalan kaki sebenar dari pintu stesen, bukan jarak garis lurus.</li>
            <li>
              <b>anggaran</b> bermaksud laluannya belum pasti: mungkin ada jalan besar tanpa laluan pejalan kaki, atau pintu
              stesen yang belum dipetakan. Semak laluan dahulu, terutama selepas gelap.
            </li>
            <li>Masjid disenaraikan dahulu, kemudian surau. Surau dalam pusat beli-belah atau pejabat ikut waktu bangunan.</li>
            <li>Waktu berbuka dan tarawih berbeza antara masjid. Semak maklumat terkini dalam aplikasi Jejak Masjid.</li>
          </ul>
        </section>

        <section className="sp-prose" aria-labelledby="soalan-lazim">
          <h2 id="soalan-lazim">Soalan lazim</h2>
          {view.faq.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>
                {f.a}
                {f.stationLinks?.length ? (
                  <>
                    {' Lihat stesen: '}
                    {f.stationLinks.map((link, i) => (
                      <span key={link.href}>
                        {i > 0 ? ' · ' : null}
                        <a href={link.href}>{link.label}</a>
                      </span>
                    ))}
                  </>
                ) : null}
              </p>
            </div>
          ))}
        </section>

        {view.english.length > 0 && (
          <section className="sp-prose" lang="en" aria-labelledby="english">
            <h2 id="english">Mosques near KL train stations (English)</h2>
            <p>
              Walking times are measured along real footpaths from the station exit. Each mosque name links to its page on
              Jejak Masjid.
            </p>
            <ul>
              {view.english.map((e) => (
                <li key={e.station}>
                  <b>{e.station}:</b> {e.text}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="sp-prose">
          <p>
            Data laluan pejalan kaki daripada OpenStreetMap; data stesen GTFS daripada data.gov.my. Jika ada masjid atau
            surau yang tertinggal, atau maklumat yang kurang tepat, laporkan melalui aplikasi Jejak Masjid.
          </p>
          <p>
            Setiap kunjungan boleh dicatat sebagai jejak peribadi dalam <a href="/download">aplikasi Jejak Masjid</a>. Tiada
            perlumbaan, cuma catatan perjalanan sendiri. Semoga setiap langkah ke masjid membawa ketenangan.
          </p>
        </section>
      </article>
    </main>
  )
}
