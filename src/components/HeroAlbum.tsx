import { ChevronLeft, ChevronRight, MapPin, Pause, Play } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { Locale } from '@/lib/i18n'
import { paperTurnFrames } from '@/lib/paper-turn'
import { albumPhotos as photos } from '@/lib/album-photos'
import './hero-album.css'

const labels = {
  ms: { title: 'Album masjid', prev: 'Foto sebelumnya', next: 'Foto seterusnya', pause: 'Jeda tayangan slaid', play: 'Mainkan tayangan slaid' },
  en: { title: 'Mosque album', prev: 'Previous photo', next: 'Next photo', pause: 'Pause slideshow', play: 'Play slideshow' },
}

const hold = 1500
const turn = 600
const timing = { '--album-hold': `${hold}ms`, '--album-turn': `${turn}ms` } as CSSProperties
const wrap = (i: number) => (i + photos.length) % photos.length
const source = (i: number) => `/revamp/${photos[i].id}.webp`

function AlbumPage({ index, active, folding, onImage }: {
  index: number
  active: boolean
  folding: boolean
  onImage: (i: number, ok: boolean) => void
}) {
  const photo = photos[index]
  const sheet = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = sheet.current!
    if (!folding || !el.animate) return
    const frames = paperTurnFrames()
    const animations = (['face', 'reverse', 'shade'] as const).map(side =>
      el.querySelector('.jm-' + side)!.animate(frames[side], {
        duration: turn * .75, delay: turn * .02, fill: 'both', easing: 'cubic-bezier(.36,.2,.28,.96)',
      }))
    return () => animations.forEach(animation => animation.cancel())
  }, [folding])

  return <div ref={sheet} hidden={!active && !folding} className={folding ? 'jm-turn' : active ? 'jm-arrival' : undefined}>
    <div className="jm-face">
      <div className="jm-print" data-mosque={photo.id}>
        <img className="jm-photo" alt="" src={source(index)} style={{ objectPosition: '50% ' + photo.focus }}
          fetchPriority={index === 0 ? 'high' : 'low'} draggable={false}
          onLoad={() => onImage(index, true)} onError={() => onImage(index, false)} />
        <div className="jm-caption">
          <MapPin strokeWidth={2.6} />
          <b>{photo.name}</b><span>{photo.place}</span>
        </div>
      </div>
    </div>
    {folding && <>
      <div className="jm-reverse">
        <span><img src="/revamp/seal.svg" alt="" draggable={false} /></span>
      </div>
      <div className="jm-shadow-window"><div className="jm-shade" /></div>
    </>}
  </div>
}

function Postmark() {
  return <>
    <div className="jm-tape" />
    <div className="jm-postmark">
      <svg className="jm-ink" viewBox="0 0 150 42" fill="none" stroke="currentColor" strokeWidth="3.5">
        {[9, 21, 33].map(y => <path key={y} d={`M0 ${y}q12.5 -10 25 0t25 0t25 0t25 0t25 0t25 0`} />)}
      </svg>
      <img src="/revamp/seal.svg" width={140} height={140} alt="" draggable={false} />
      <i /><i /><i /><i />
    </div>
  </>
}

export function HeroAlbum({ locale }: { locale: Locale }) {
  const copy = labels[locale]
  const album = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const press = useRef<{ x: number; y: number; width: number; time: number | null } | null>(null)
  const loaded = useRef(new Set<number>())
  const failed = useRef(new Set<number>())
  const [dragging, setDragging] = useState(false)
  const [index, setIndex] = useState(0)
  const [previous, setPrevious] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [visible, setVisible] = useState(false)
  const pending = useRef<number | null>(null)
  const turning = previous !== null
  const playing = ready && visible && !paused
  const current = photos[index]

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    function preference() {
      setReduced(motion.matches)
      if (motion.matches) {
        pending.current = null
        press.current = null
        setDragging(false)
        setPaused(true)
        setPrevious(null)
      }
    }
    preference()
    // Wilayah can already be loaded by the time React hydrates the server HTML.
    if (album.current?.querySelector<HTMLImageElement>('.jm-photo')?.naturalWidth) loaded.current.add(0)
    setReady(true)
    motion.addEventListener('change', preference)
    let inView = true
    const sync = () => {
      if (!inView || document.hidden) {
        pending.current = null
        press.current = null
        setDragging(false)
        setPrevious(null)
      }
      setVisible(inView && !document.hidden)
    }
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .25
      sync()
    }, { threshold: .25 }) : null
    observer?.observe(album.current!)
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      motion.removeEventListener('change', preference)
      document.removeEventListener('visibilitychange', sync)
      observer?.disconnect()
      pending.current = null
    }
  }, [])

  function reveal(next: number) {
    pending.current = null
    setPrevious(reduced ? null : index)
    setIndex(next)
  }

  function imageReady(i: number, ok: boolean) {
    if (ok) {
      loaded.current.add(i)
      if (pending.current === i) reveal(i)
    } else {
      failed.current.add(i)
      if (pending.current === i) {
        pending.current = null
        setPaused(true)
      }
    }
  }

  function show(step: number, manual = true) {
    if (manual) setPaused(true)
    let next = wrap(index + step)
    while (next !== index && failed.current.has(next)) next = wrap(next + step)
    if (next === index) return setPaused(true)
    if (loaded.current.has(next)) reveal(next)
    else pending.current = next
  }

  useEffect(() => {
    if (dragging) return
    if (turning) {
      const timer = window.setTimeout(() => setPrevious(null), turn)
      return () => window.clearTimeout(timer)
    }
    if (!playing) return
    const timer = window.setTimeout(() => show(1, false), hold)
    return () => window.clearTimeout(timer)
  }, [index, playing, reduced, turning, dragging])

  // The same browser animations drive automatic playback and direct manipulation.
  // Seek their clocks while a finger holds the page, then let the stamp land.
  const tracks = useRef<Animation[]>([])
  useLayoutEffect(() => {
    if (!dragging) return
    tracks.current = scene.current!.getAnimations({ subtree: true })
    for (const a of tracks.current) {
      a.pause()
      a.currentTime = press.current?.time ?? 0
    }
    return () => {
      for (const a of tracks.current) if (a.playState !== 'idle') a.play()
      tracks.current = []
    }
  }, [dragging])

  function drag(e: PointerEvent) {
    const start = press.current
    if (!start || !e.isPrimary || reduced) return
    const distance = start.x - e.clientX
    if (start.time === null) {
      if (turning || distance < 12 || distance <= Math.abs(e.clientY - start.y)) return
      if (!loaded.current.has(wrap(index + 1)) || !scene.current?.getAnimations) return
      pending.current = null
      setPaused(true)
      setDragging(true)
      setPrevious(index)
      setIndex(wrap(index + 1))
    }
    start.time = turn * (.075 + .49 * Math.min(1, Math.max(0, distance / start.width)))
    for (const a of tracks.current) a.currentTime = start.time
  }

  function release(e: PointerEvent) {
    const start = press.current
    press.current = null
    if (!start || !e.isPrimary) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (start.time !== null) {
      setDragging(false)
      if ((dx > -26 || e.type === 'pointercancel') && previous !== null) {
        setIndex(previous)
        setPrevious(null)
      }
      return
    }
    if (e.type === 'pointercancel' || Math.abs(dy) > Math.max(12, Math.abs(dx))) return
    if (Math.abs(dx) < 10 || Math.abs(dx) > 34) show(dx > 34 ? -1 : 1)
  }

  return <div className="jm-album" style={timing} ref={album} role="group" aria-label={copy.title}
    data-ready={ready} data-turn={turning} data-playing={playing && !turning}
    onKeyDown={e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      show(e.key === 'ArrowLeft' ? -1 : 1)
    }}>
    <span className="sr-only" aria-live={paused ? 'polite' : 'off'} aria-atomic="true">
      {current.name}, {current.place} ({index + 1}/{photos.length})
    </span>
    <div className="jm-album-scene" ref={scene} aria-hidden="true"
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        press.current = { x: e.clientX, y: e.clientY, width: e.currentTarget.clientWidth * .7, time: null }
      }}
      onPointerMove={drag} onPointerCancel={release} onPointerUp={release}>
      <svg className="jm-flight" viewBox="0 0 731 542" fill="none" stroke="currentColor"
        strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 8">
        <path d="M50 390C-13 282 86 229 106 280C123 334 -3 344 54 190C94 125 127 251 186 190M593 328C754 358 785 188 695 220C616 248 703 341 814 269" />
      </svg>
      <div className="jm-backing" />
      <div className="jm-stack">
        {/* Keep physical prints mounted so even revalidating browsers reuse the same images. */}
        {photos.map((photo, i) => (ready || i === 0) && <AlbumPage key={photo.id} index={i}
          active={index === i} folding={previous === i} onImage={imageReady} />)}
      </div>
      <Postmark />
    </div>
    <div className="jm-album-controls">
      <button type="button" aria-label={copy.prev} onClick={() => show(-1)}><ChevronLeft /></button>
      <div aria-hidden="true" className="jm-album-ticks">
        {photos.map((photo, i) => <span key={photo.id} data-current={i === index} />)}
      </div>
      <button type="button" aria-label={copy.next} onClick={() => show(1)}><ChevronRight /></button>
      <button type="button" aria-label={paused ? copy.play : copy.pause} onClick={() => {
        pending.current = null
        setPaused(!paused)
      }}>{paused ? <Play /> : <Pause />}</button>
    </div>
  </div>
}
