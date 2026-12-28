import Rakan from './Rakan'
import Header from './Header'
import Footer from './Footer'
import { Container } from './ui/Section'
import PublicStats from './PublicStats'
import { PressLinks } from './TrustStrip'
import CompanyDetails from './CompanyDetails'
import Principles from './Principles'
import { COMPANY, partnerProfileUrl } from '@/lib/company'
import { PARTNERS_ALTERNATES, type Locale } from '@/lib/i18n'
import { partnersCopy } from '@/lib/partners-copy'
import type { PublicStats as Stats } from '@/lib/public-stats'
import { seo } from '@/lib/seo'

export function partnersHead(locale: Locale) {
  const { title, description } = partnersCopy(locale).partners
  return seo({ title, description, path: PARTNERS_ALTERNATES[locale], alternates: PARTNERS_ALTERNATES })
}

const button = 'inline-flex min-h-11 items-center justify-center rounded-full px-6 py-3 text-sm font-semibold'

export default function Partners({ locale, stats = null }: { locale: Locale; stats?: Stats | null }) {
  if (locale === 'ms') return <Rakan stats={stats} />
  const copy = partnersCopy(locale).partners
  const pdf = partnerProfileUrl(locale)
  return <><Header /><main id="main-content">
    <section className="on-deep bg-deep py-16 text-deep-foreground sm:py-24"><Container>
      <h1 className="max-w-3xl text-4xl leading-tight sm:text-5xl">{copy.hero}</h1>
      <p className="mt-5 max-w-2xl text-lg">We’re looking for a venue, community project or publisher to make a free visitor guide. You check one detail. We prepare the card. Each side shares it once, only after both approve.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a className={`${button} bg-accent text-accent-foreground`} href={`${COMPANY.whatsapp}?text=${encodeURIComponent('Hi Loqman, could we discuss a visitor guide with Jejak Masjid?')}`}>Discuss a guide</a>
        <a className="self-center underline underline-offset-4" href="/stesen/masjid-jamek">See a live station guide (Malay)</a>
        {pdf ? <a className={`${button} bg-accent text-accent-foreground hover:bg-accent/90`} href={pdf}>{copy.pdf}</a> : null}
        <a className={`${button} border border-white/40 text-deep-foreground hover:bg-white/10`} href="#maklumat-syarikat">{copy.contact}</a>
      </div>
    </Container></section>
    <PublicStats locale={locale} stats={stats} summary />
    <Container className="space-y-16 py-16 sm:space-y-20 sm:py-24">
      <section aria-labelledby="who-heading"><h2 id="who-heading" className="text-2xl sm:text-3xl">{copy.whoTitle}</h2><p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted-foreground">{copy.who}</p></section>
      <section aria-labelledby="ways-heading"><h2 id="ways-heading" className="text-2xl sm:text-3xl">{copy.waysTitle}</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">{copy.ways.map(item => <article key={item.title} className="rounded-[20px] border border-border bg-surface p-7 sm:p-9"><h3 className="text-xl">{item.title}</h3><p className="mt-4 leading-relaxed text-muted-foreground">{item.body}</p></article>)}</div>
      </section>
      <section aria-labelledby="steps-heading"><h2 id="steps-heading" className="text-2xl sm:text-3xl">{copy.stepsTitle}</h2>
        <ol className="mt-6 grid gap-5 md:grid-cols-2">{copy.steps.map((step, index) => <li key={step} className="flex gap-4 rounded-[20px] border border-border bg-surface p-6"><span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-deep font-display font-extrabold text-deep-foreground">{index + 1}</span><span className="leading-relaxed">{step}</span></li>)}</ol>
        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{copy.stepsNote}</p>
      </section>
      <Principles locale={locale} title={copy.principlesTitle} id="principles-heading" />
    </Container>
    <Container className="pb-16"><PressLinks locale={locale} className="text-sm" /></Container>
    <Container className="pb-16 sm:pb-24">
      <CompanyDetails locale={locale} />
      <p className="mt-8 max-w-3xl text-lg leading-relaxed">{copy.closing} <a className="font-semibold underline underline-offset-4" href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>{' · '}<a className="font-semibold underline underline-offset-4" href={COMPANY.whatsapp}>WhatsApp</a></p>
    </Container>
  </main><Footer /></>
}
