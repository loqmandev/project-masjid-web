import { useCallback, useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react'
import {
  ESOLAT_URL,
  reportHref,
  routesByFloor,
  type FloorCode,
  type GuidePhotoView,
  type GuideView,
} from '@/lib/visual-directions'

/**
 * JM-075 visitor template parts. Everything a search engine or a no-JS visitor needs (every
 * verified route, the arrival landmark, all photos with captions) is in the server HTML.
 * JavaScript only filters the route list and adds gallery buttons and the enlarged viewer.
 */

const useHydrated = () => {
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  return hydrated
}

type Choice = FloorCode | 'unsure'
const CHOICES: { value: Choice; label: string }[] = [
  { value: 'G', label: 'G' },
  { value: 'L1', label: 'L1' },
  { value: 'L2', label: 'L2' },
  { value: 'L3', label: 'L3' },
  { value: 'unsure', label: 'Not sure' },
]
const anchor = (c: Choice) => `vd-from-${c.toLowerCase()}`

/** "Level 5 · Blue Zone", directly under the H1 (REQ-02). */
export function GuideAnswer({ guide }: { guide: GuideView }) {
  return (
    <p className="vd-answer">{guide.answer}</p>
  )
}

/** Starting-floor picker and every verified route (REQ-03 to REQ-07, REQ-16, REQ-36). */
export function FloorPicker({ guide }: { guide: GuideView }) {
  const hydrated = useHydrated()
  const [selected, setSelected] = useState<Choice | null>(null)
  const rows = routesByFloor(guide)
  const shown = (c: Choice) => selected === null || selected === c
  const status =
    selected === null
      ? ''
      : selected === 'unsure'
        ? 'Showing directions when you are not sure of your floor.'
        : `Showing directions from ${selected}.`
  return (
    <section aria-labelledby="vd-floor-title" className="vd-card">
      <h2 id="vd-floor-title" className="m-h2">
        Which floor are you on?
      </h2>
      <div role="group" aria-label="Starting floor" className="vd-floors">
        {CHOICES.map((c) =>
          hydrated ? (
            <button
              key={c.value}
              type="button"
              className="vd-floor"
              aria-pressed={selected === c.value}
              onClick={() => setSelected(selected === c.value ? null : c.value)}
            >
              {c.label}
            </button>
          ) : (
            <a key={c.value} className="vd-floor" href={`#${anchor(c.value)}`}>
              {c.label}
            </a>
          ),
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
      <div className="vd-routes">
        {rows.map((r) => (
          <div key={r.floor} id={anchor(r.floor)} className="vd-route" hidden={!shown(r.floor)}>
            <h3>From {r.floor}</h3>
            {r.lift && (
              <p>
                <b>Lift</b> · {r.lift.landmark}
              </p>
            )}
            {r.escalator && (
              <p>
                <b>Escalator</b> · {r.escalator.landmark}
              </p>
            )}
            {r.lift && r.escalator ? (
              <p className="vd-muted">
                Take either one in the <b>{guide.zone}</b> up to <b>{guide.destination}</b>.
              </p>
            ) : r.lift || r.escalator ? (
              <p className="vd-muted">
                Go up to <b>{guide.destination}</b> in the <b>{guide.zone}</b>.
              </p>
            ) : null}
            {/* REQ-06: an unverified mode is omitted and the visitor follows the signs. */}
            {(!r.lift || !r.escalator) && (
              <p className="vd-muted">
                Follow the {guide.zone} signs to {guide.destination}.
              </p>
            )}
          </div>
        ))}
        <div id={anchor('unsure')} className="vd-route" hidden={!shown('unsure')}>
          <h3>Not sure which floor?</h3>
          <p>{guide.unsure}</p>
        </div>
      </div>
      <div className="vd-arrival">
        <h3>When you reach {guide.destination}</h3>
        <p>{guide.arrivalText}</p>
      </div>
      {guide.confirmation && <p className="vd-note">{guide.confirmation}</p>}
      <p className="vd-note">
        Shop landmarks can change. Follow the signs inside the mall.{' '}
        <a className="vd-link" href={reportHref(guide, selected)}>
          Report incorrect directions
        </a>
      </p>
    </section>
  )
}

/** True when the browser page itself is zoomed in (pinch-zoom / page scale > 1). */
export function isPageZoomed() {
  return typeof window !== 'undefined' && (window.visualViewport?.scale ?? 1) > 1.01
}

/**
 * Seven captioned photos, entrance first (REQ-07/08/09/34). A scroll-snap strip (native
 * swipe) in the server HTML; after hydration: previous/next, arrow keys, and an enlarged
 * viewer (native <dialog>: Escape closes, focus returns to the button that opened it).
 */
export function GuideGallery({ photos }: { photos: GuidePhotoView[] }) {
  const hydrated = useHydrated()
  const strip = useRef<HTMLDivElement>(null)
  const viewer = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const enlarge = useRef<HTMLButtonElement>(null)
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  // Browser page zoom (pinch-zoomed page, visualViewport.scale > 1): horizontal drags must pan the
  // page, so the frame gives touch back to the browser *before* the next drag starts (touch-action
  // is fixed at pointerdown) and swipes are ignored. Tracked live via visualViewport resize.
  const [pageZoomed, setPageZoomed] = useState(false)
  const n = photos.length

  const scrollTo = useCallback((i: number) => {
    const root = strip.current
    const child = root?.children[i] as HTMLElement | undefined
    if (!root || !child) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    root.scrollTo({
      left: child.offsetLeft - root.offsetLeft - (root.clientWidth - child.offsetWidth) / 2,
      behavior: reduced ? 'auto' : 'smooth',
    })
  }, [])
  const go = useCallback(
    (i: number) => {
      const next = Math.max(0, Math.min(n - 1, i))
      setIndex(next)
      setZoom(false)
      scrollTo(next)
    },
    [n, scrollTo],
  )

  useEffect(() => {
    const root = strip.current
    if (!root) return
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const mid = root.scrollLeft + root.clientWidth / 2
        let best = 0
        let bestDistance = Infinity
        Array.from(root.children).forEach((c, i) => {
          const el = c as HTMLElement
          const d = Math.abs(el.offsetLeft - root.offsetLeft + el.offsetWidth / 2 - mid)
          if (d < bestDistance) {
            bestDistance = d
            best = i
          }
        })
        setIndex(best)
      })
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      root.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setPageZoomed(isPageZoomed())
    update()
    vv.addEventListener('resize', update)
    return () => vv.removeEventListener('resize', update)
  }, [])

  useEffect(() => {
    const dialog = viewer.current
    if (!dialog) return
    const onClose = () => {
      setZoom(false)
      scrollTo(index)
      // Return focus to what opened the viewer when it can take focus (a button); a tapped photo
      // cannot, so focus goes to the Enlarge button instead of falling back to <body>.
      const target = opener.current?.matches('button, [href], [tabindex]') ? opener.current : enlarge.current
      target?.focus()
    }
    dialog.addEventListener('close', onClose)
    return () => dialog.removeEventListener('close', onClose)
  }, [index, scrollTo])

  const open = (from: HTMLElement, i = index) => {
    opener.current = from
    setIndex(i)
    const dialog = viewer.current
    if (dialog && !dialog.open) dialog.showModal?.()
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      go(index + 1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      go(index - 1)
    }
  }

  // Swipe inside the enlarged viewer (the strip swipes natively). Only a gesture that used exactly
  // one pointer from start to end counts: any second finger (a pinch) or a cancel voids it until
  // every pointer is lifted. Ignored while zoomed, so panning never changes the photo.
  const gesture = useRef<{ start: [number, number] | null; pointers: Set<number>; void: boolean }>({
    start: null,
    pointers: new Set(),
    void: false,
  })
  const onPointerDown = (e: PointerEvent) => {
    const g = gesture.current
    if (g.pointers.size === 0) {
      g.void = false
      g.start = null
    }
    g.pointers.add(e.pointerId)
    if (g.pointers.size > 1 || zoom || isPageZoomed()) g.void = true
    else g.start = [e.clientX, e.clientY]
  }
  const onPointerUp = (e: PointerEvent) => {
    const g = gesture.current
    g.pointers.delete(e.pointerId)
    const s = g.start
    const voided = g.void
    if (g.pointers.size > 0) {
      g.void = true
      return
    }
    g.start = null
    if (!s || voided || zoom || isPageZoomed()) return
    const dx = e.clientX - s[0]
    const dy = e.clientY - s[1]
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(index + (dx < 0 ? 1 : -1))
  }
  const onPointerCancel = (e: PointerEvent) => {
    const g = gesture.current
    g.pointers.delete(e.pointerId)
    g.void = true
    g.start = null
  }

  const current = photos[index]
  return (
    <section aria-labelledby="vd-photos-title" className="vd-section">
      <h2 id="vd-photos-title" className="m-h2">
        Look for the blue wall
      </h2>
      <div
        ref={strip}
        className="vd-strip"
        role="region"
        aria-label="Photos of the way in. Swipe, or use the arrow keys."
        tabIndex={0}
        onKeyDown={onKey}
      >
        {photos.map((p, i) => (
          <figure key={p.src} className="vd-shot">
            <img
              src={p.src}
              alt={p.alt}
              width={p.width}
              height={p.height}
              loading={i === 0 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : undefined}
              decoding={i === 0 ? 'sync' : 'async'}
              onClick={hydrated ? (e) => open(e.currentTarget, i) : undefined}
            />
            <figcaption>
              <span className="vd-count">
                {i + 1} / {n}
              </span>{' '}
              {p.caption}
              {p.held && <span className="vd-held"> · Preview only: release hold open</span>}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="vd-controls">
        {hydrated && n > 1 && (
          <>
            <button type="button" className="vd-icon" aria-label="Previous photo" disabled={index === 0} onClick={() => go(index - 1)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <span className="vd-counter" aria-hidden="true">
              {index + 1} / {n}
            </span>
            <button type="button" className="vd-icon" aria-label="Next photo" disabled={index === n - 1} onClick={() => go(index + 1)}>
              <ChevronRight aria-hidden="true" />
            </button>
            <button ref={enlarge} type="button" className="m-btn m-btn-ghost vd-enlarge" onClick={(e) => open(e.currentTarget)}>
              <Expand aria-hidden="true" />
              Enlarge photo {index + 1}
            </button>
          </>
        )}
      </div>
      <dialog ref={viewer} className="vd-viewer" aria-labelledby="vd-viewer-title" onKeyDown={onKey}>
        {/* Client-only: the server HTML keeps exactly one <img> per photo. */}
        {hydrated && current && (
          <>
            <div className="vd-viewer-bar">
              <h2 id="vd-viewer-title">
                Photo {index + 1} of {n}
              </h2>
              <button
                type="button"
                className="m-btn m-btn-ghost"
                aria-pressed={zoom}
                onClick={() => setZoom(!zoom)}
              >
                {zoom ? 'Zoom out' : 'Zoom in'}
              </button>
              <button type="button" className="m-btn m-btn-ghost" onClick={() => viewer.current?.close()}>
                <X aria-hidden="true" />
                Close
              </button>
            </div>
            <div
              className="vd-viewer-frame"
              data-zoom={zoom ? 'on' : undefined}
              data-page-zoom={pageZoomed ? 'on' : undefined}
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
            >
              <img src={current.src} alt={current.alt} width={current.width} height={current.height} />
            </div>
            <div className="vd-viewer-bar">
              <button type="button" className="vd-icon" aria-label="Previous photo" disabled={index === 0} onClick={() => go(index - 1)}>
                <ChevronLeft aria-hidden="true" />
              </button>
              <p className="vd-viewer-caption">{current.caption}</p>
              <button type="button" className="vd-icon" aria-label="Next photo" disabled={index === n - 1} onClick={() => go(index + 1)}>
                <ChevronRight aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </dialog>
    </section>
  )
}

/**
 * No server prayer times for today: the official source, never stale times (REQ-13). The e-Solat
 * home page opens on zone WLY01 unless the visitor saved another zone, so the zone is named here.
 */
export function PrayerFallback({ zone, zoneName }: { zone: string; zoneName: string }) {
  return (
    <section aria-labelledby="vd-prayer-title">
      <h2 id="vd-prayer-title" className="m-h2">
        Prayer times today
      </h2>
      <p className="m-0 text-muted-foreground">
        Today&rsquo;s times are not available here right now.{' '}
        <a className="vd-link" href={ESOLAT_URL} target="_blank" rel="noopener">
          Check JAKIM e-Solat ↗
        </a>{' '}
        · Zone {zone} ({zoneName})
      </p>
    </section>
  )
}

/** Local QA preview only (loopback, flagged build): says plainly that release holds are open. */
export function PreviewBanner({ guide }: { guide: GuideView }) {
  const holds = guide.holds
  return (
    <div className="vd-preview" role="note">
      <b>Local QA preview · not approved for release.</b> {holds.length} release hold
      {holds.length === 1 ? '' : 's'} open.
      <details>
        <summary>Show holds</summary>
        <ul>
          {holds.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </details>
    </div>
  )
}
