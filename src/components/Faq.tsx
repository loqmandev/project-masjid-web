import { CircleHelp, Plus } from 'lucide-react'
import { BrandTitle } from './BrandTitle'
import { t, type Locale } from '@/lib/i18n'

export default function Faq({ locale = 'ms' }: { locale?: Locale }) {
  const { faq, nav } = t(locale)
  return <section id="faq" className="jm-wrap jm-pair jm-faq">
    <div>
      <p className="jm-kicker">{nav.faqFull}</p>
      <h2><BrandTitle name="faq" locale={locale} /></h2>
      <a className="jm-button" href="/support"><CircleHelp aria-hidden size={19}/>{faq.support}</a>
    </div>
    <div>
      {faq.items.map((item, i) => <details key={item.q} open={i === 0}>
        <summary>{item.q}<Plus aria-hidden size={22} /></summary>
        <p>{item.a}</p>
      </details>)}
    </div>
  </section>
}
