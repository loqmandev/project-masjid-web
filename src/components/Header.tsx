import { useLocation } from '@tanstack/react-router'
import { ChevronDown, Globe, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Signature } from '@/components/ui/Logo'
import { Container } from '@/components/ui/Section'
import { PRODUCTS, productHref } from '@/lib/site'
import { DOWNLOAD_ALTERNATES, IBADAH_ALTERNATES, FEATURES_ALTERNATES, localeForPath, SUPPORT_ALTERNATES, t, twinForPath } from '@/lib/i18n'

export default function Header() {
  const path = useLocation({ select: location => location.pathname })
  return <HeaderContent path={path} />
}

/** Kept separate so keyboard behavior can be tested without a router harness. */
export function HeaderContent({ path }: { path: string }) {
  const locale = localeForPath(path)
  const copy = t(locale)
  const twin = twinForPath(path)
  const home = locale === 'ms' ? '/' : '/en'
  const anchor = path === home ? '' : home
  // Top-level links, in reading order. Home-page anchors (reviews, FAQ) live in the footer now; the
  // collaboration page is a top-level link, so the Produk menu leaves it out.
  const links = [
    { href: `${anchor}#ciri`, label: copy.nav.features },
    { href: '/blog', label: copy.nav.blog },
    { href: locale === 'ms' ? '/rakan' : '/en/partners', label: copy.nav.collaborate },
    { href: SUPPORT_ALTERNATES[locale], label: copy.nav.supportUs },
  ]
  const more = [
    { href: FEATURES_ALTERNATES[locale], label: copy.highlights.all },
    { href: '/panduan-tren', label: copy.highlights.rail },
    { href: IBADAH_ALTERNATES[locale], label: 'Jejak Ibadah' },
  ]
  const menuProducts = PRODUCTS.filter(product => product.id !== 'collaboration')
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const products = useRef<HTMLDetailsElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const close = (event: KeyboardEvent | MouseEvent) => {
      if (event instanceof KeyboardEvent && event.key !== 'Escape') return
      if (event instanceof MouseEvent && header.current?.contains(event.target as Node)) {
        if (!products.current?.contains(event.target as Node) && products.current) products.current.open = false
        return
      }
      if (event instanceof KeyboardEvent) {
        if (products.current?.open) products.current.querySelector('summary')?.focus()
        else if (open) menuButton.current?.focus()
      }
      if (products.current) products.current.open = false
      setOpen(false)
    }
    const wide = matchMedia('(min-width: 1024px)')
    const resize = () => setOpen(false)
    document.addEventListener('keydown', close)
    document.addEventListener('click', close)
    wide.addEventListener('change', resize)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('click', close)
      wide.removeEventListener('change', resize)
    }
  }, [open])

  useEffect(() => {
    setOpen(false)
    if (products.current) products.current.open = false
  }, [path])

  return (
    <header ref={header} className="site-header sticky top-0 z-50 bg-background" data-landing={path === home}>
      {twin ? <a href="#main-content" className="skip-link">{copy.nav.skip}</a> : null}
      <Container className="header-bar flex h-16 items-center gap-3 sm:h-20">
        <a href={home} aria-label={copy.nav.home} className="shrink-0">
          <Signature />
        </a>
        <nav className="header-navigation ml-6 hidden items-center gap-1 lg:flex xl:ml-10" aria-label={copy.nav.main}>
          <details ref={products} className="product-nav">
            <summary className="header-link cursor-pointer list-none gap-1">
              {copy.nav.products}<ChevronDown className="size-3.5" aria-hidden="true" />
            </summary>
            <div className="product-list">
              {more.map(link => <a key={link.href} href={link.href}>{link.label}</a>)}
              {menuProducts.map(product => (
                <a key={product.id} href={productHref(product, locale)} onClick={() => { if (products.current) products.current.open = false }}>
                  <span className="font-display font-extrabold">{copy.products[product.id].name}{product.external ? <><span aria-hidden="true"> ↗</span><span className="sr-only"> ({copy.nav.external}: {new URL(product.href).hostname})</span></> : null}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{copy.products[product.id].status}</span>
                </a>
              ))}
            </div>
          </details>
          {links.map(link => <a key={link.href} className="header-link" href={link.href}>{link.label}</a>)}
        </nav>
        <div className="header-actions ml-auto flex items-center gap-2 sm:gap-3">
          {twin ? <a className="header-language hidden lg:inline-flex" lang={locale === 'ms' ? 'en' : 'ms'} href={twin} aria-label={copy.nav.language}><Globe className="size-4" aria-hidden="true" />{copy.nav.languageShort}</a> : null}
          <a href={DOWNLOAD_ALTERNATES[locale]} className="header-download jm-press inline-flex min-h-11 shrink-0 items-center rounded-full bg-primary px-4 py-2.5 font-display text-sm font-extrabold text-primary-foreground hover:bg-primary-strong sm:px-5">{copy.nav.download}</a>
          <button ref={menuButton} type="button" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border lg:hidden" aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? copy.nav.close : copy.nav.open} onClick={() => { setOpen(!open); if (products.current) products.current.open = false }}>
            {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
          </button>
        </div>
      </Container>
      <nav id="mobile-nav" hidden={!open} aria-label={copy.nav.mobile} className="mobile-navigation border-t border-border bg-background lg:hidden">
        <Container className="flex flex-col py-3">
          {links.map(link => <a key={link.href} href={link.href} className="mobile-link" onClick={() => setOpen(false)}>{link.label}</a>)}
          {more.map(link => <a key={link.href} href={link.href} className="mobile-link" onClick={() => setOpen(false)}>{link.label}</a>)}
          <p className="mobile-heading">{copy.nav.products}</p>
          {menuProducts.map(product => (
            <a key={product.id} href={productHref(product, locale)} className="mobile-link mobile-product" onClick={() => setOpen(false)}>
              <span>{copy.products[product.id].name}{product.external ? <span aria-hidden="true"> ↗</span> : null}</span>
              <small>{copy.products[product.id].status}</small>
            </a>
          ))}
          {twin ? <a href={twin} lang={locale === 'ms' ? 'en' : 'ms'} className="mobile-link mobile-language"><Globe className="size-4" aria-hidden="true" />{copy.nav.language}</a> : null}
        </Container>
      </nav>
    </header>
  )
}
