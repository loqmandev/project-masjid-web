import Header from './Header'
import Hero from './Hero'
import TrustStrip from './TrustStrip'
import Features from './Features'
import Reviews from './Reviews'
import Media from './Media'
import Ecosystem from './Ecosystem'
import Faq from './Faq'
import DevelopmentSupport from './DevelopmentSupport'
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
  // The hero is text and HTML/CSS widgets only: nothing to preload, the LCP element is the H1.
  return seo({ title, description, path: HOME_ALTERNATES[locale], alternates: HOME_ALTERNATES })
}

export default function Homepage({ locale, stats = null, chipEnabled = false }: { locale: Locale; stats?: Stats | null; chipEnabled?: boolean }) {
  return <><Header /><main id="main-content"><Hero locale={locale} /><TrustStrip locale={locale} /><PublicStats locale={locale} stats={stats} /><Features locale={locale} /><Reviews locale={locale} /><BlogTeaser locale={locale} /><Media locale={locale} /><CollaborationBand locale={locale} /><Ecosystem locale={locale} /><DevelopmentSupport locale={locale} enabled={chipEnabled} /><Faq locale={locale} /><Cta locale={locale} /></main><Footer />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData(t(locale).faq.items)) }} />
  </>
}
