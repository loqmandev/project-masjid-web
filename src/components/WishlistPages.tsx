import { useEffect, useState } from 'react'
import './rail-detail.css'

import Footer from '@/components/Footer'
import Header from '@/components/Header'
import StoreBadges from '@/components/ui/StoreBadges'
import { LogoMark } from '@/components/ui/Logo'
import { Container } from '@/components/ui/Section'
import { SITE, absoluteUrl } from '@/lib/site'
import {
  type WishlistPlace,
  type WishlistSource,
  androidImportIntentUrl,
  appImportUrl,
  formatShareCode,
  placeArea,
} from '@/lib/wishlist'

/** JM Wishlist page chrome (JM-008). Copy is Malay, calm, no "kami" (BRAND.md). Same shell as the invite page. */
export function WishlistShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main lang="ms" className="rg-wishlist relative overflow-hidden">
        <Container className="relative max-w-xl py-14 text-center sm:py-20">{children}</Container>
      </main>
      <Footer />
    </>
  )
}

/**
 * "Buka dalam app" / "Simpan ke JM Wishlist": the custom-scheme link on the server, swapped after hydration on Android
 * for an intent:// URL that falls through to the Play listing. Navigates only on tap, never automatically.
 */
export function OpenInAppButton({ source, refValue, label }: { source: WishlistSource; refValue: string; label: string }) {
  const [href, setHref] = useState(() => appImportUrl(source, refValue))
  useEffect(() => {
    if (/Android/i.test(navigator.userAgent)) setHref(androidImportIntentUrl(source, refValue))
  }, [source, refValue])
  return (
    <div className="mt-9">
      <a
        href={href}
        className="jm-press inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-full bg-primary px-7 py-3 font-display text-base font-extrabold text-primary-foreground transition-colors hover:bg-primary-strong"
      >
        {label}
      </a>
      <p className="mt-3 text-sm text-subtle-foreground">Perlukan Jejak Masjid versi terkini</p>
    </div>
  )
}

export function PlaceList({ places, showWalk = false }: { places: WishlistPlace[]; showWalk?: boolean }) {
  return (
    <ol className="rg-saved-places space-y-2 text-left">
      {places.map((p, i) => {
        const area = placeArea(p)
        return (
          <li key={`${p.slug ?? p.name}-${i}`} className="rounded-[16px] border border-border bg-surface px-4 py-3">
            <p className="font-semibold leading-snug text-foreground">
              {p.slug ? (
                <a href={`/masjid/${p.slug}`} className="hover:underline">
                  {p.name}
                </a>
              ) : (
                p.name
              )}
            </p>
            {area || (showWalk && p.walkMin !== undefined) ? (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {area}
                {area && showWalk && p.walkMin !== undefined ? ' · ' : ''}
                {showWalk && p.walkMin !== undefined
                  ? `${p.confidence === 'check' ? 'anggaran ' : ''}${p.walkMin} min jalan kaki`
                  : ''}
              </p>
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}

export function NoAppSteps({ code }: { code?: string }) {
  return (
    <>
      <div aria-hidden className="path-rule mx-auto my-12 max-w-xs" />
      <h2 className="text-2xl leading-tight text-foreground">Belum ada app?</h2>
      <StoreBadges size="compact" locale="ms" className="mt-6 justify-center" />
      <ol className="mx-auto mt-9 max-w-sm space-y-3 text-left text-muted-foreground">
        <Step n={1}>Pasang Jejak Masjid</Step>
        {code ? (
          <>
            <Step n={2}>Buka Profil → Wishlist → Import dengan kod</Step>
            <Step n={3}>Masukkan kod di atas</Step>
          </>
        ) : (
          <Step n={2}>Kembali ke pautan ini dan tekan butang di atas</Step>
        )}
      </ol>
    </>
  )
}

export function ShareCodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 2400)
    return () => clearTimeout(t)
  }, [copied])
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
    } catch {
      // Clipboard can be blocked (in-app browsers). The code stays selectable on screen.
    }
  }
  return (
    <div className="mx-auto mt-10 max-w-xs rounded-[20px] border border-border bg-surface px-5 py-6">
      <p className="text-sm text-subtle-foreground">Kod senarai</p>
      <p
        className="mt-2 font-mono text-[1.75rem] leading-none tracking-[0.12em] text-foreground select-all"
        aria-label={`Kod senarai ${code.split('').join(' ')}`}
      >
        {formatShareCode(code)}
      </p>
      <button
        type="button"
        onClick={copy}
        className="jm-press mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-border-strong px-5 py-2 font-display text-sm font-extrabold text-foreground transition-colors hover:border-primary hover:bg-primary-tint"
      >
        {copied ? 'Disalin' : 'Salin kod'}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Kod senarai disalin' : ''}
      </span>
    </div>
  )
}

export function WishlistHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <LogoMark className="mx-auto h-16 w-16" />
      <p className="mt-7 text-sm font-semibold text-subtle-foreground">JM Wishlist</p>
      <h1 className="mt-2 text-[2rem] leading-tight text-foreground sm:text-4xl">{title}</h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{subtitle}</p>
    </>
  )
}

export function MissingWishlist({ kind }: { kind: 'share' | 'template' }) {
  return (
    <WishlistShell>
      <LogoMark className="mx-auto h-16 w-16" />
      <h1 className="mt-7 text-[2rem] leading-tight text-foreground sm:text-4xl">
        {kind === 'share' ? 'Senarai ini tiada lagi' : 'Senarai ini tidak dijumpai'}
      </h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
        {kind === 'share'
          ? 'Pautan ini mungkin sudah dihentikan oleh pemiliknya, atau tidak lengkap. Minta mereka kongsi semula.'
          : 'Semak semula pautan, atau buka Jejak Masjid untuk cari masjid berdekatan.'}
      </p>
      <a
        href="/download"
        className="jm-press mt-9 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-7 py-3 font-display text-base font-extrabold text-primary-foreground transition-colors hover:bg-primary-strong"
      >
        Muat turun app
      </a>
    </WishlistShell>
  )
}

export function WishlistUnavailable() {
  return (
    <WishlistShell>
      <LogoMark className="mx-auto h-16 w-16" />
      <h1 className="mt-7 text-[2rem] leading-tight text-foreground sm:text-4xl">Senarai belum dapat dibuka</h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
        Cuba sebentar lagi.
      </p>
    </WishlistShell>
  )
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-tint text-xs font-bold text-primary-strong">
        {n}
      </span>
      <span className="leading-relaxed">{children}</span>
    </li>
  )
}

/** head() for every wishlist page: noindex, never a canonical link (noindex + canonical sends mixed signals). */
export function wishlistHead(input: { title: string; description: string; robots: string; referrer?: boolean }) {
  return {
    meta: [
      { title: `${input.title} | Jejak Masjid` },
      { name: 'description', content: input.description },
      { name: 'robots', content: input.robots },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Jejak Masjid' },
      { property: 'og:title', content: input.title },
      { property: 'og:description', content: input.description },
      { property: 'og:image', content: absoluteUrl(SITE.ogImage) },
      ...(input.referrer ? [{ name: 'referrer', content: 'no-referrer' }] : []),
    ],
    links: [],
  }
}
