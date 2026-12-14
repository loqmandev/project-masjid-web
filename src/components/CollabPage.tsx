import { useEffect, useState } from 'react'

import Footer from '@/components/Footer'
import Header from '@/components/Header'
import StoreBadges from '@/components/ui/StoreBadges'
import { LogoMark } from '@/components/ui/Logo'
import { Container } from '@/components/ui/Section'
import { type CollabPage as CollabPageData, collabAppUrl, collabDates, collabHasEnded, collabIntentUrl } from '@/lib/collab'

/**
 * Collab fallback page body (JM-044, SPEC_collab-tracking-links §6.2). English UI. Shown only when the app did not
 * open the link: banner, title, tagline, dates, partner, "Open in Jejak Masjid" (same `ref`) and the store badges.
 */
export function CollabShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="relative overflow-hidden">
        <Container className="relative max-w-xl py-14 text-center sm:py-20">{children}</Container>
      </main>
      <Footer />
    </>
  )
}

export function CollabBody({ collab, refCode, now }: { collab: CollabPageData; refCode: string | null; now?: number }) {
  const ended = collabHasEnded(collab.endsAt, now)
  return (
    <>
      {collab.bannerUrl ? (
        <img
          src={collab.bannerUrl}
          alt=""
          className="mx-auto aspect-[16/9] w-full rounded-[20px] border border-border object-cover"
          width={1280}
          height={720}
        />
      ) : (
        <LogoMark className="mx-auto h-16 w-16" />
      )}
      <h1 className="mt-7 text-[2rem] leading-tight text-foreground sm:text-4xl">{collab.title}</h1>
      {collab.tagline ? (
        <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">{collab.tagline}</p>
      ) : null}
      <p className="mt-4 text-sm text-subtle-foreground" data-testid="collab-partner">
        {collab.partnerLabel ?? collab.partnerName}
      </p>
      <p className="mt-1 text-sm text-subtle-foreground" data-testid="collab-dates">
        {collabDates(collab.startsAt, collab.endsAt)}
      </p>
      {ended ? (
        <p className="mx-auto mt-6 max-w-md rounded-[16px] border border-border bg-surface px-4 py-3 text-muted-foreground">
          This Collab has ended.
        </p>
      ) : null}

      <OpenCollabButton slug={collab.slug} refCode={refCode} />

      <div aria-hidden className="path-rule mx-auto my-12 max-w-xs" />
      <h2 className="text-2xl leading-tight text-foreground">Don't have the app?</h2>
      <StoreBadges size="compact" className="mt-6 justify-center" />
      <ol className="mx-auto mt-9 max-w-sm space-y-3 text-left text-muted-foreground">
        <Step n={1}>Install Jejak Masjid</Step>
        <Step n={2}>Come back to this link and tap Open in Jejak Masjid</Step>
      </ol>
    </>
  )
}

/**
 * The custom-scheme link on the server, swapped after hydration on Android for an intent:// URL that falls through to
 * the Play listing. Navigates only on tap, never automatically. Carries the same `ref` so a later tap is attributed.
 */
function OpenCollabButton({ slug, refCode }: { slug: string; refCode: string | null }) {
  const [href, setHref] = useState(() => collabAppUrl(slug, refCode))
  useEffect(() => {
    if (/Android/i.test(navigator.userAgent)) setHref(collabIntentUrl(slug, refCode))
  }, [slug, refCode])
  return (
    <div className="mt-9">
      <a
        href={href}
        className="jm-press inline-flex min-h-12 w-full max-w-xs items-center justify-center rounded-full bg-primary px-7 py-3 font-display text-base font-extrabold text-primary-foreground transition-colors hover:bg-primary-strong"
      >
        Open in Jejak Masjid
      </a>
    </div>
  )
}

const sentOpens = new Set<string>()

/**
 * Fires the open beacon once per page load for a page opened with a well-formed `ref` (SPEC §6.2). Crawlers that run no
 * script never reach it. The key set survives React re-mounts (StrictMode, re-renders), not a reload.
 */
export function useCollabOpenBeacon(slug: string, refCode: string | null, send: (data: { slug: string; ref: string }) => Promise<unknown>) {
  useEffect(() => {
    if (!refCode) return
    const key = `${slug}|${refCode}`
    if (sentOpens.has(key)) return
    sentOpens.add(key)
    send({ slug, ref: refCode }).catch(() => {
      /* Best effort. */
    })
  }, [slug, refCode, send])
}

/** Test hook: forget sent beacons (a new "page load"). */
export function resetCollabOpenBeacons() {
  sentOpens.clear()
}

export function MissingCollab() {
  return (
    <CollabShell>
      <LogoMark className="mx-auto h-16 w-16" />
      <h1 className="mt-7 text-[2rem] leading-tight text-foreground sm:text-4xl">Collab not found</h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
        This link may be wrong, or the Collab is no longer available.
      </p>
      <a
        href="/download"
        className="jm-press mt-9 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-7 py-3 font-display text-base font-extrabold text-primary-foreground transition-colors hover:bg-primary-strong"
      >
        Download the app
      </a>
    </CollabShell>
  )
}

export function CollabUnavailable() {
  return (
    <CollabShell>
      <LogoMark className="mx-auto h-16 w-16" />
      <h1 className="mt-7 text-[2rem] leading-tight text-foreground sm:text-4xl">Please try again shortly</h1>
      <p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
        This page could not load right now.
      </p>
    </CollabShell>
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
