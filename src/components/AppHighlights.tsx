import { ArrowRight } from 'lucide-react'
import { BrandTitle } from './BrandTitle'
import { DOWNLOAD_ALTERNATES, FEATURES_ALTERNATES, t, type Locale } from '@/lib/i18n'

/** Static app widgets demonstrate the layout. They must never be read as live prayer times. */
export default function AppHighlights({ locale, full = false }: { locale: Locale; full?: boolean }) {
  const copy = t(locale).highlights
  return <>
    <section className="jm-widgets">
      <div className="jm-wrap jm-pair">
        <div>
          <p className="jm-kicker">{copy.widgets}</p>
          <h2><BrandTitle name="widgets" locale={locale} /></h2>
          <p className="jm-lead">{copy.widgetBody}</p>
        </div>
        <figure className="jm-widget-grid">
          <img loading="lazy" alt={copy.schedule} src="/revamp/widget.webp" />
          <div className="jm-prayer-sample" role="img" aria-label={copy.next}>
            <div aria-hidden="true"><span>Kuala Lumpur</span><b>1:06:00</b></div>
            {['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak'].map((label, i) =>
              <div aria-hidden="true" key={label}><span>{label}</span>{' '}<b>{['5:50','1:06','4:14','7:07','8:17'][i]}</b></div>
            )}
          </div>
          <img loading="lazy" alt={copy.streak} src="/revamp/streak.webp" />
          <figcaption>{copy.sample}</figcaption>
        </figure>
      </div>
    </section>
    <section className="jm-wrapped">
      <div className="jm-wrap jm-pair">
        <div>
          <p className="jm-kicker">{copy.passport}</p>
          <h2><BrandTitle name="wrapped" locale={locale} /></h2>
          <p className="jm-lead">{copy.wrapped}</p>
          <a className="jm-button" href={(full ? DOWNLOAD_ALTERNATES : FEATURES_ALTERNATES)[locale]}>
            {full ? t(locale).hero.download : copy.discover}<ArrowRight aria-hidden size={19}/>
          </a>
        </div>
        <div className="jm-keepsake">
          <div>
            <img loading="lazy" alt={copy.mosque} src="/revamp/kk.webp" />
            <img loading="lazy" alt="" src="/revamp/seal.svg" width={140} height={140} />
            <b>2026 Wrapped</b>
          </div>
        </div>
      </div>
    </section>
  </>
}
