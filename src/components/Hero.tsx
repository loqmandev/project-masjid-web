import { HeroAlbum } from './HeroAlbum'
import { ArrowDown, Smartphone, Star } from 'lucide-react'
import { BrandTitle } from './BrandTitle'
import { DOWNLOAD_ALTERNATES, t, type Locale } from '@/lib/i18n'
import { STORE_RATINGS } from '@/lib/social-proof'

export function DownloadButton({ locale }: { locale: Locale }) {
  return <a className="jm-button" href={DOWNLOAD_ALTERNATES[locale]}>
    <Smartphone size={21} aria-hidden />{t(locale).hero.download}
  </a>
}

export default function Hero({ locale = 'ms' }: { locale?: Locale }) {
  const copy = t(locale).hero
  const rating = STORE_RATINGS[0]
  return (
    <section className="jm-hero" aria-labelledby="hero-title">
      <div className="jm-wrap jm-hero-inner">
        <div className="jm-hero-copy">
          <p className="jm-kicker"><Smartphone size={21} aria-hidden />{copy.eyebrow}</p>
          <h1 id="hero-title"><BrandTitle name="hero" locale={locale} /></h1>
          <p className="jm-lead">{copy.supporting}</p>
          <div className="jm-actions">
            <DownloadButton locale={locale} />
            <a className="jm-text-link" href="#ciri">{copy.explore}<ArrowDown size={18} aria-hidden /></a>
          </div>
          <a className="jm-rating" href={rating.sourceUrl}>
            <span aria-hidden>{Array.from({ length: 5 }, (_, i) => <Star key={i} size={19} />)}</span>
            <strong>{rating.score}</strong>{' '}{rating.store} {rating.locale}
          </a>
        </div>
        <div className="jm-hero-media">
          <HeroAlbum locale={locale} />
          <div className="jm-phone">
            <img width={864} height={1920} src="/screens/features/map.webp" alt={copy.screen} />
          </div>
        </div>
      </div>
    </section>
  )
}
