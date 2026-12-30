import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react'
import { ArrowLeft, ArrowRight, Maximize2, X } from 'lucide-react'
import { BrandTitle } from '@/components/BrandTitle'
import { FEATURES_ALTERNATES, type Locale } from '@/lib/i18n'
import { featureGallery, type FeatureScreen, type Gallery } from '@/lib/feature-gallery'
import './feature-gallery.css'

type Selection = { group: 'featured' | 'examples'; index: number }
type WindowRange = { first: number; count: number }
const imagePath = (id: string) => `/screens/features/${id}.webp`

function counter({ first, count }: WindowRange, total: number) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(first + 1)}${count > 1 ? '–' + pad(first + count) : ''} / ${pad(total)}`
}

function Arrows({ copy, move, start, end }: {
  copy: Gallery
  move: (direction: number) => void
  start?: boolean
  end?: boolean
}) {
  return <div className="fg-arrows">
    <button type="button" aria-label={copy.previous} disabled={start} onClick={() => move(-1)}>
      <ArrowLeft aria-hidden="true" size={21} />
    </button>
    <button type="button" aria-label={copy.next} disabled={end} onClick={() => move(1)}>
      <ArrowRight aria-hidden="true" size={21} />
    </button>
  </div>
}

function Viewer({ copy, selection, onClose }: {
  copy: Gallery
  selection: Selection
  onClose: (current: number) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [index, setIndex] = useState(selection.index)
  const items = copy[selection.group]
  const current = items[index]
  const title = useId()
  const description = useId()

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  function move(step: number) {
    setIndex(i => (i + step + items.length) % items.length)
  }

  return <dialog ref={dialog} className="fg-dialog" aria-labelledby={title} aria-describedby={description}
    onClose={event => { if (!event.currentTarget.open) onClose(index) }}
    onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}
    onKeyDown={event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      move(event.key === 'ArrowRight' ? 1 : -1)
    }}>
    <div className="fg-viewer">
      <div className="fg-row">
        <h2 id={title} aria-live="polite">{selection.group === 'examples' && copy.testLabel + ' · '}{current.title}</h2>
        <button type="button" className="fg-close" aria-label={copy.close} onClick={() => dialog.current?.close()}>
          <X aria-hidden="true" size={22} />
        </button>
      </div>
      <div className="fg-media"
        onTouchStart={e => {
          const first = e.touches[0]
          touch.current = e.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null
        }}
        onTouchEnd={e => {
          const start = touch.current
          touch.current = null
          if (!start || e.touches.length || (window.visualViewport?.scale ?? 1) > 1.05) return
          const end = e.changedTouches[0]
          const dx = end.clientX - start.x
          if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - start.y) * 1.3)) move(dx < 0 ? 1 : -1)
        }}>
        <img key={current.id} width={864} height={1920} src={imagePath(current.id)} alt={current.alt} />
      </div>
      <p id={description}>{current.copy}</p>
      <div className="fg-row">
        <span className="fg-counter">{counter({ first: index, count: 1 }, items.length)}</span>
        <Arrows copy={copy} move={move} />
      </div>
    </div>
  </dialog>
}

function FeatureCard({ item, group, index, copy, open, eager }: Selection & {
  item: FeatureScreen
  copy: Gallery
  open: (selection: Selection) => void
  eager?: boolean
}) {
  const { focus, id, action } = item
  if (!focus) return null
  // Use the original 864 × 1920 capture for the close-up and full view.
  const ratio = 450 / (focus[1] - focus[0])
  const crop = {
    '--fg-ratio': ratio,
    '--fg-width': Math.min(85, ratio * 98) + '%',
    '--fg-offset': -focus[0] / 10 + '%',
  } as CSSProperties

  // The same links also work before hydration, with JS disabled, or in a new tab.
  function view(event: MouseEvent<HTMLAnchorElement>, selection: Selection) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    if (typeof HTMLDialogElement === 'undefined' || typeof HTMLDialogElement.prototype.showModal !== 'function') return
    event.preventDefault()
    open(selection)
  }

  return <li data-screen={id}>
    <a href={imagePath(id)} className="fg-focus" aria-haspopup="dialog"
      aria-label={`${group === 'examples' ? copy.expandSample : copy.expand} · ${item.title}`}
      onClick={event => view(event, { group, index })}>
      <span className="fg-crop" style={crop}>
        <img width={864} height={1920} loading={eager ? 'eager' : 'lazy'} decoding="async" src={imagePath(id)} alt={item.alt} />
      </span>
      <span className="fg-zoom"><Maximize2 aria-hidden="true" size={17} /></span>
    </a>
    <div className="fg-caption">
      <h3>{item.title}</h3>
      <p>{item.copy}</p>
      {action && ('href' in action
        ? <a href={action.href}>{action.label}<ArrowRight aria-hidden="true" size={18} /></a>
        : <a href={imagePath(action.sample)} aria-haspopup="dialog" onClick={event => view(event, {
            group: 'examples', index: copy.examples.findIndex(example => example.id === action.sample),
          })}>{action.label}<Maximize2 aria-hidden="true" size={16} /></a>
      )}
    </div>
  </li>
}

export default function Features({ locale = 'ms', full = false }: { locale?: Locale; full?: boolean }) {
  const copy = featureGallery[locale]
  const heading = useId()
  const Heading = full ? 'h1' : 'h2'
  const track = useRef<HTMLUListElement>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [range, setRange] = useState<WindowRange>({ first: 0, count: 1 })
  const total = copy.featured.length

  useEffect(() => {
    const list = track.current
    if (full || !list) return
    const [firstCard, secondCard] = Array.from(list.children) as HTMLElement[]
    function sync() {
      if (!list?.clientWidth) return
      const step = secondCard.offsetLeft - firstCard.offsetLeft
      if (step <= 0) return
      // Count whole cards only. The final card snaps to the trailing gutter on mobile.
      const count = Math.min(total, Math.max(1, 1 + Math.floor((list.clientWidth - firstCard.offsetWidth + 2) / step)))
      const atEnd = list.scrollWidth - list.clientWidth - list.scrollLeft < 3
      const first = atEnd ? total - count : Math.min(total - count, Math.max(0, Math.round(list.scrollLeft / step)))
      setRange(prev => prev.first === first && prev.count === count ? prev : { first, count })
    }
    sync()
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null
    resize?.observe(list)
    list.addEventListener('scroll', sync, { passive: true })
    return () => {
      resize?.disconnect()
      list.removeEventListener('scroll', sync)
    }
  }, [full, total])

  function scrollToCard(index: number, instant = false) {
    const list = track.current
    if (!list) return
    const position = Math.max(0, Math.min(total - range.count, index))
    const card = list.children[position] as HTMLElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    list.scrollTo({ left: card.offsetLeft, behavior: instant || reduced ? 'instant' : 'smooth' })
  }

  function handleKey(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const current = (event.target as HTMLElement).closest('li')
    const first = current ? Array.from(event.currentTarget.children).indexOf(current) : range.first
    const index = first + (event.key === 'ArrowRight' ? 1 : -1)
    if (current) event.currentTarget.children[index]?.querySelector('a')?.focus({ preventScroll: true })
    scrollToCard(index)
  }

  return <section id="ciri" tabIndex={-1} className={`jm-features ${full ? 'fg-full' : 'fg-home'}`} aria-labelledby={heading}>
    <div className="fg-wrap">
      <div className="fg-row">
        <Heading id={heading} className="fg-title"><BrandTitle name="features" locale={locale} /></Heading>
        {!full && <Arrows copy={copy} start={!range.first} end={range.first + range.count >= total}
          move={step => scrollToCard(range.first + step * range.count)} />}
      </div>
      <div className="fg-row fg-meta">
        <p>{copy.hint}</p>
        {!full && <span className="fg-counter" aria-live="polite">{counter(range, total)}</span>}
      </div>
      <ul ref={track} className="fg-track" tabIndex={full ? undefined : 0} onKeyDown={full ? undefined : handleKey}>
        {copy.featured.map((item, index) => <FeatureCard key={item.id} item={item} index={index} group="featured"
          copy={copy} open={setSelection} eager={full && index === 0} />)}
      </ul>
      {full ? <div className="fg-more">
        <h2>{copy.more}</h2>
        <p>{copy.testNote}</p>
        <ul className="fg-examples">
          {copy.examples.map((item, index) => <FeatureCard key={item.id} item={item} index={index} group="examples"
            copy={copy} open={setSelection} />)}
        </ul>
      </div> : <div className="fg-row fg-bottom">
        <a href={FEATURES_ALTERNATES[locale]}>{copy.all}<ArrowRight size={19} aria-hidden="true" /></a>
        <span className="fg-meter" aria-hidden="true">
          <span style={{ width: range.count / total * 100 + '%', transform: `translateX(${range.first / range.count * 100}%)` }} />
        </span>
      </div>}
      <p className="fg-source">{copy.source}</p>
    </div>
    {selection && <Viewer copy={copy} selection={selection} onClose={index => {
      setSelection(null)
      if (!full && selection.group === 'featured' && (index < range.first || index >= range.first + range.count)) {
        scrollToCard(index, true)
      }
    }} />}
  </section>
}
