import { ArrowRight } from 'lucide-react'
import { Container } from './ui/Section'
import type { Locale } from '@/lib/i18n'

/** Home-page card for the station post (JM-006). The post is in Malay; the English card says so. */
const COPY = {
  ms: {
    eyebrow: 'Dari blog',
    title: 'Masjid & Surau Berdekatan Stesen LRT, MRT & KTM',
    body: 'Senarai ikut laluan di Lembah Klang: berapa minit jalan kaki, pintu keluar mana, dan masjid untuk solat Jumaat.',
    cta: 'Lihat senarai',
  },
  en: {
    eyebrow: 'From the blog (in Malay)',
    title: 'Mosques & surau near LRT, MRT & KTM stations',
    body: 'Every Klang Valley rail line, station by station: walking minutes, which exit, and where to pray Jumaat.',
    cta: 'See the list',
  },
} as const

/** Official line colours (transit_line.colour), decorative only. The code is painted by CSS (`.line-badge::before`),
 * not text content: as text, adjacent badges read as one string ("KJKGPYAGSPMRKBKD") after the teaser copy. */
const LINES = [
  ['KJ', '#D50032', '#fff'], ['KG', '#047940', '#fff'], ['PY', '#FFCD00', '#1a1a1a'], ['AG', '#E57200', '#fff'],
  ['SP', '#76232F', '#fff'], ['MR', '#84BD00', '#1a1a1a'], ['KB', '#3C5A9F', '#fff'], ['KD', '#DC2420', '#fff'],
] as const

export default function BlogTeaser({ locale }: { locale: Locale }) {
  const c = COPY[locale]
  return <section aria-labelledby="blog-teaser-heading" className="pb-20 sm:pb-28">
    <Container>
      <a href="/blog/masjid-dekat-stesen-lrt-mrt-ktm" className="blog-teaser group grid items-center gap-8 rounded-[24px] border border-border bg-surface p-7 sm:p-10 hover:bg-surface-sunken lg:grid-cols-[1fr_auto]">
        <div>
          <p className="text-sm font-extrabold uppercase tracking-wide text-primary">{c.eyebrow}</p>
          <h2 id="blog-teaser-heading" className="mt-3 max-w-2xl text-2xl leading-tight sm:text-3xl">{c.title}</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-muted-foreground">{c.body}</p>
          <span className="mt-6 inline-flex items-center gap-2 font-display font-extrabold text-primary">{c.cta}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
        </div>
        <div aria-hidden="true" className="hidden grid-cols-4 gap-3 lg:grid">
          {LINES.map(([code, bg, fg]) => <span key={code} data-code={code} className="line-badge grid size-14 place-items-center rounded-2xl font-display text-lg font-extrabold" style={{ background: bg, color: fg }} />)}
        </div>
      </a>
    </Container>
  </section>
}
