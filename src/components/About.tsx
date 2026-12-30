import Header from './Header'
import Footer from './Footer'
import { Container } from './ui/Section'
import CompanyDetails from './CompanyDetails'
import Principles from './Principles'
import { ABOUT_CONTENT, ABOUT_PLACEHOLDER } from '@/lib/about-content'
import { ABOUT_ALTERNATES, type Locale } from '@/lib/i18n'
import { partnersCopy } from '@/lib/partners-copy'
import { seo } from '@/lib/seo'

/** Unpublished: noindex, and the route 404s unless ABOUT_PAGE_ENABLED is "true". */
export function aboutHead(locale: Locale) {
  const { title, description } = partnersCopy(locale).about
  return seo({ title, description, path: ABOUT_ALTERNATES[locale], alternates: ABOUT_ALTERNATES, noindex: true })
}

export default function About({ locale }: { locale: Locale }) {
  const copy = partnersCopy(locale).about
  const content = ABOUT_CONTENT
  const placeholder = (value: string) => value || ABOUT_PLACEHOLDER[locale]
  return <><Header /><main id="main-content" className="jm-interior">
    <div className="jm-paper"><Container><h1 className="jm-display">{copy.title}</h1></Container></div>
    <Container className="space-y-16 py-16 sm:space-y-20 sm:py-24">
    <div className="grid gap-5 md:grid-cols-2">
      <section aria-labelledby="vision-heading" className="rounded-[20px] border border-border bg-surface p-7 sm:p-9"><h2 id="vision-heading" className="text-2xl">{copy.visionTitle}</h2><p className="mt-4 text-lg leading-relaxed">{copy.vision}</p></section>
      <section aria-labelledby="mission-heading" className="rounded-[20px] border border-border bg-surface p-7 sm:p-9"><h2 id="mission-heading" className="text-2xl">{copy.missionTitle}</h2><p className="mt-4 leading-relaxed">{copy.mission}</p></section>
    </div>
    <Principles locale={locale} title={copy.valuesTitle} id="values-heading" />
    <section aria-labelledby="founder-heading" data-placeholder="founder">
      <h2 id="founder-heading" className="text-2xl sm:text-3xl">{copy.founderTitle}</h2>
      <div className="mt-6 grid gap-8 md:grid-cols-[14rem_1fr]">
        {content.founderPhoto.src
          ? <img src={content.founderPhoto.src} alt={content.founderPhoto.alt[locale]} width={224} height={224} className="rounded-[20px]" />
          : <div role="img" aria-label="Placeholder" className="grid aspect-square place-items-center rounded-[20px] border border-dashed border-border-strong bg-surface-sunken p-4 text-center text-sm text-muted-foreground">{ABOUT_PLACEHOLDER[locale]}</div>}
        <div className="space-y-5 leading-relaxed">
          <p>{placeholder(content.founderBio[locale])}</p>
          <p>{placeholder(content.founderStory[locale])}</p>
          <p className="text-sm text-muted-foreground">{copy.launch}: {placeholder(content.launchMonth[locale])}</p>
        </div>
      </div>
    </section>
    <CompanyDetails locale={locale} />
  </Container></main><Footer /></>
}
