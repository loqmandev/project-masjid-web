import { MoonStar } from 'lucide-react'
import Header from './Header'
import Footer from './Footer'
import Cta from './Cta'
import Features from './Features'
import Faq from './Faq'
import AppHighlights from './AppHighlights'
import { DownloadButton } from './Hero'
import { BrandTitle } from './BrandTitle'
import StoreBadges from './ui/StoreBadges'
import { DOWNLOAD_ALTERNATES, FEATURES_ALTERNATES, IBADAH_ALTERNATES, t, type Locale } from '@/lib/i18n'
import { seo, faqStructuredData } from '@/lib/seo'

const paths = { features: FEATURES_ALTERNATES, ibadah: IBADAH_ALTERNATES, download: DOWNLOAD_ALTERNATES }
type Page = keyof typeof paths

export function appPageHead(page: Page, locale: Locale) {
  const { highlights, nav } = t(locale)
  const alternates = paths[page]
  const [title, description] = {
    features: [highlights.featureTitle, highlights.appIntro],
    ibadah: ['Jejak Ibadah', highlights.ibadah],
    download: [nav.download, highlights.downloadIntro],
  }[page]
  return seo({ title, description, alternates, path: alternates[locale] })
}

export function AppPage({ page, locale }: { page: Page; locale: Locale }) {
  const { highlights: copy, nav, faq } = t(locale)
  return <>
    <Header />
    <main id="main-content">
      {page === 'features' && <>
        <Features locale={locale} full />
        <AppHighlights locale={locale} full />
        <Cta locale={locale} />
      </>}
      {page === 'download' && <>
        <section className="jm-hero">
          <div className="jm-wrap jm-pair">
            <div>
              <p className="jm-kicker">{nav.download}</p>
              <h1><BrandTitle name="cta" locale={locale} /></h1>
              <p className="jm-lead">{copy.downloadIntro}</p>
              <StoreBadges locale={locale} className="jm-store-badges" />
            </div>
            <div className="jm-store-art" aria-hidden>
              <div className="jm-phone"><img src="/screens/features/map.webp" width={864} height={1920} alt="" /></div>
              <div className="jm-phone"><img src="/screens/features/saved.webp" width={864} height={1920} alt="" /></div>
              <img className="jm-seal" src="/revamp/seal.svg" width={140} height={140} alt="" />
            </div>
          </div>
        </section>
        <Faq locale={locale} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData(faq.items)) }} />
      </>}
      {page === 'ibadah' && <section className="jm-hero">
        <div className="jm-wrap jm-pair">
          <div>
            <p className="jm-kicker"><MoonStar aria-hidden />Jejak Masjid × MyQurban</p>
            <h1 className="jm-display">Jejak Ibadah</h1>
            <p className="jm-lead">{copy.ibadah}</p>
            <ul className="jm-steps">{copy.steps.map(step => <li key={step}>{step}</li>)}</ul>
            <DownloadButton locale={locale} />
          </div>
          <aside className="jm-note"><h2>{copy.interest}</h2><p>{copy.noPayment}</p></aside>
        </div>
      </section>}
    </main>
    <Footer />
  </>
}
