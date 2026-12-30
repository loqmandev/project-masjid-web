import { useLocation } from '@tanstack/react-router'
import { Signature } from '@/components/ui/Logo'
import { Container } from '@/components/ui/Section'
import { APP_STORE_URL, PLAY_STORE_URL, PRODUCTS, productHref, SITE } from '@/lib/site'
import { albumPhotos } from '@/lib/album-photos'
import { operatorLine } from '@/lib/company'
import { FEATURES_ALTERNATES, IBADAH_ALTERNATES, localeForPath, SUPPORT_ALTERNATES, t } from '@/lib/i18n'

export default function Footer() {
  const path = useLocation({ select: location => location.pathname })
  const locale = localeForPath(path)
  const copy = t(locale)
  return (
    <footer className="on-deep bg-deep py-14">
      <Container>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_.8fr_1fr]">
          <div>
            <Signature dark />
            <p className="mt-5 max-w-sm leading-relaxed text-deep-muted">{copy.footer.note}</p>
            <p className="mt-6 font-display text-lg font-bold text-deep-foreground">{copy.footer.thanks}</p>
          </div>
          <nav aria-label={copy.footer.products}>
            <h2 className="mb-4 text-lg text-deep-foreground">{copy.footer.products}</h2>
            <ul className="space-y-3 text-sm text-deep-muted">
              {PRODUCTS.map(product => <li key={product.id}><a className="hover:text-deep-foreground" href={productHref(product, locale)}>{copy.products[product.id].name}{product.external ? <><span aria-hidden="true"> ↗</span><span className="sr-only"> ({copy.nav.external}: {new URL(product.href).hostname})</span></> : null}</a></li>)}
            </ul>
          </nav>
          <nav aria-label={copy.footer.app}>
            <h2 className="mb-4 text-lg text-deep-foreground">{copy.footer.app}</h2>
            <ul className="space-y-3 text-sm text-deep-muted">
              <li><a href={FEATURES_ALTERNATES[locale]}>{copy.nav.features}</a></li>
              <li><a href="/panduan-tren">{copy.highlights.rail}</a></li>
              <li><a href={IBADAH_ALTERNATES[locale]}>Jejak Ibadah</a></li>
              <li><a href={APP_STORE_URL} className="hover:text-deep-foreground">App Store</a></li>
              <li><a href={PLAY_STORE_URL} className="hover:text-deep-foreground">Google Play</a></li>
              <li><a href={SUPPORT_ALTERNATES[locale]} className="hover:text-deep-foreground">{copy.development.link}</a></li>
              <li><a href="/download" className="hover:text-deep-foreground">{copy.nav.download}</a></li>
            </ul>
          </nav>
          <nav aria-label={copy.footer.company}>
            <h2 className="mb-4 text-lg text-deep-foreground">{copy.footer.company}</h2>
            <ul className="space-y-3 text-sm text-deep-muted">
              <li><a href="/blog" className="hover:text-deep-foreground">{copy.nav.blog}</a></li><li><a href={locale === 'ms' ? '/rakan' : '/en/partners'} className="hover:text-deep-foreground">{copy.nav.collaborate}</a></li><li><a href={locale === 'ms' ? '/#faq' : '/en#faq'} className="hover:text-deep-foreground">{copy.nav.faqFull}</a></li><li><a href="/support">{copy.footer.help}</a></li><li>{locale === 'ms' ? <a href="/privasi">Dasar Privasi</a> : <a href="/privacy">Privacy Policy</a>}</li><li><a href="/tos">Terms of Service</a></li>
              <li><a className="break-words" href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
            </ul>
          </nav>
        </div>
        <div className="path-rule my-10" />
        <div className="space-y-2 text-sm leading-relaxed text-deep-muted">
          <p>© {new Date().getFullYear()} {SITE.name}.</p>
          <p>{operatorLine(locale)}</p>
          {(path === '/' || path === '/en') && <details>
            <summary className="cursor-pointer">{locale === 'ms' ? 'Kredit foto masjid' : 'Mosque photo credits'}</summary>
            <p className="mt-2">© CEphoto, Uwe Aranas · Wikimedia Commons · <a className="underline" href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a> · {locale === 'ms' ? 'Dipotong mengikut bingkai' : 'Cropped to fit'}</p>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
              {albumPhotos.map(photo => <li key={photo.id}>
                <a className="underline" href={`https://commons.wikimedia.org/wiki/File:${photo.file}`}>{photo.name}</a>
              </li>)}
            </ul>
          </details>}
        </div>
      </Container>
    </footer>
  )
}
