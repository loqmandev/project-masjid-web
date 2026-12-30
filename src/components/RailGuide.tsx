import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ChevronRight, Route, Search, TrainFront } from 'lucide-react'
import Header from './Header'
import Footer from './Footer'
import {
  findRailMatches,
  guideLineHref,
  guideStationHref,
  RAIL_POST_PATH,
  type RailGuideData,
} from '@/lib/rail-guide'
import './rail-guide.css'

function RailSearch({ data }: { data: RailGuideData }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const form = useRef<HTMLFormElement>(null)
  const matches = findRailMatches(data, query)

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!form.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  return (
    <form
      ref={form}
      role="search"
      className="rg-search"
      action="#laluan"
      onSubmit={(e) => {
        if (!query.trim()) {
          setOpen(false)
          return
        }
        e.preventDefault()
        if (matches.length) window.location.assign(matches[0].href)
        else setOpen(true)
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.currentTarget.querySelector('input')?.focus()
          setOpen(false)
        }
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
        e.preventDefault()
        if (!open) {
          setOpen(true)
          return
        }
        const choices = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input, a'))
        const pos = choices.indexOf(e.target as HTMLElement)
        choices[(pos + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length]?.focus()
      }}
    >
      <Search aria-hidden size={22} />
      <input
        aria-label="Cari stesen atau laluan"
        aria-controls="rg-results"
        type="search"
        autoComplete="off"
        placeholder="Cari stesen atau laluan"
        value={query}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value)
          setOpen(true)
        }}
      />
      <button type="submit">Cari</button>
      <div className="rg-results" id="rg-results" hidden={!open}>
        {open && matches.map((item) => (
          <a key={item.key} href={item.href}>
            {item.line ? <Route aria-hidden size={20} /> : <TrainFront aria-hidden size={20} />}
            <b>{item.name}</b><small>{item.detail}</small>
          </a>
        ))}
        {open && !matches.length && (
          <>
            <p role="status">Tiada padanan. Cuba nama stesen lain.</p>
            <a href="#laluan" onClick={() => setOpen(false)}>Lihat semua laluan <ArrowRight aria-hidden size={18} /></a>
          </>
        )}
      </div>
    </form>
  )
}

function Badge({ line }: { line: RailGuideData['lines'][number] }) {
  return <span className="rg-badge" style={{ background: line.colour, color: line.ink }}>{line.code}</span>
}

export default function RailGuide({ data }: { data: RailGuideData }) {
  const featured = data.stations.find((s) => s.slug === 'masjid-jamek')
  return (
    <>
      <Header />
      <main className="rg" lang="ms">
        <section className="rg-hero">
          <div className="rg-wrap">
            <div className="rg-intro">
              <div className="rg-kicker"><TrainFront size={22} aria-hidden /> Tren Lembah Klang</div>
              <h1 className="jm-display">Nak solat<br /> di mana?</h1>
              <p>Cari masjid dan surau dalam 15 minit berjalan kaki dari stesen pilihan anda.</p>
              <RailSearch data={data} />
              <small>{data.served} stesen dengan tempat solat · {data.lines.length} laluan</small>
            </div>
            {featured && (
              <a href={guideStationHref(data, featured)} className="rg-photo">
                <img className="rg-arch" src="/revamp/jamek.webp" alt="Masjid Jamek Sultan Abdul Samad" />
                <img className="rg-seal" src="/revamp/seal.svg" alt="" />
                <div className="rg-card">
                  <TrainFront aria-hidden size={22} />
                  <strong>{featured.name}</strong>
                  {data.lines.filter((line) => featured.lines.includes(line.code)).map((line) => (
                    <Badge key={line.code} line={line} />
                  ))}
                </div>
              </a>
            )}
          </div>
        </section>
        <section className="rg-wrap rg-lines" id="laluan">
          <h2 className="jm-display">Pilih laluan</h2>
          <ul>
            {data.lines.map((line) => (
              <li key={line.code}>
                <a href={guideLineHref(data, line.code)}>
                  <Badge line={line} />
                  <b>{line.name}</b>
                  <span>{line.stops} stesen</span>
                  <ChevronRight aria-hidden size={20} />
                </a>
              </li>
            ))}
          </ul>
          <p>Masa berjalan kaki ialah anggaran. Semak laluan pejalan kaki dan operasi tren sebelum bertolak.</p>
          <a className="rg-article" href={RAIL_POST_PATH}>Baca panduan lengkap <ArrowRight aria-hidden size={18} /></a>
        </section>
      </main>
      <Footer />
    </>
  )
}
