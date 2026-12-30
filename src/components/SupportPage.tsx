import Header from './Header'
import Footer from './Footer'
import DevelopmentSupport from './DevelopmentSupport'
import { Container } from './ui/Section'
import { SITE } from '@/lib/site'
import { seo } from '@/lib/seo'
import { SUPPORT_ALTERNATES, t, type Locale } from '@/lib/i18n'

export function supportPageHead(locale: Locale) {
  const copy = t(locale).development
  return seo({ title: copy.title, description: copy.description, path: SUPPORT_ALTERNATES[locale], alternates: SUPPORT_ALTERNATES })
}

export default function SupportPage({ locale, chipEnabled }: { locale: Locale; chipEnabled: boolean }) {
  const copy = t(locale).development
  return <><Header /><main id="main-content" className="jm-interior jm-support pb-20 sm:pb-28">
    <DevelopmentSupport locale={locale} enabled={chipEnabled} />
    <Container>
      <section aria-labelledby="support-facts" className="ds-facts">
        <h2 id="support-facts">{copy.factsTitle}</h2>
        <dl>{copy.facts.map(fact => <div key={fact.q}><dt>{fact.q}</dt><dd>{fact.a}</dd></div>)}</dl>
        <p>{copy.contact} <a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
      </section>
    </Container>
  </main><Footer /></>
}
