import Header from './Header'
import Hero from './Hero'
import Features from './Features'
import AppHighlights from './AppHighlights'
import Reviews from './Reviews'
import Media from './Media'
import Ecosystem from './Ecosystem'
import Faq from './Faq'
import { SupportBanner } from './DevelopmentSupport'
import Cta from './Cta'
import Footer from './Footer'
import PublicStats from './PublicStats'
import CollaborationBand from './CollaborationBand'
import BlogTeaser from './BlogTeaser'
import type { PublicStats as Stats } from '@/lib/public-stats'
import { t, type Locale, HOME_ALTERNATES } from '@/lib/i18n'
import { faqStructuredData, seo } from '@/lib/seo'

export function homepageHead(locale: Locale) {
  const { title, description } = t(locale).hero
  return seo({ title, description, path: HOME_ALTERNATES[locale], alternates: HOME_ALTERNATES })
}

export default function Homepage({ locale, stats = null }: { locale: Locale; stats?: Stats | null }) {
  const copy = t(locale)
  return <>
    <Header />
    <main id="main-content">
      <Hero locale={locale} />
      <Features locale={locale} />
      <AppHighlights locale={locale} />
      <PublicStats locale={locale} stats={stats} />
      <div className="jm-wrap jm-about-links">
        <details>
          <summary>{copy.highlights.reviews}</summary>
          <Reviews locale={locale} />
          <Media locale={locale} />
          <BlogTeaser locale={locale} />
        </details>
        <details>
          <summary>{copy.highlights.partners}</summary>
          <CollaborationBand locale={locale} />
          <Ecosystem locale={locale} />
          <SupportBanner locale={locale} />
        </details>
      </div>
      <Faq locale={locale} />
      <Cta locale={locale} />
    </main>
    <Footer />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData(copy.faq.items)) }} />
  </>
}
