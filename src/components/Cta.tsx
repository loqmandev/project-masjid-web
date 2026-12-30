import { BrandTitle } from './BrandTitle'
import { DownloadButton } from './Hero'
import type { Locale } from '@/lib/i18n'

export default function Cta({ locale = 'ms' }: { locale?: Locale }) {
  return <section className="jm-invite"><div className="jm-wrap">
    <h2><BrandTitle name="cta" locale={locale} /></h2>
    <DownloadButton locale={locale} />
  </div></section>
}
