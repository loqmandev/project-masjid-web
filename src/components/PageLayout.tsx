import type { ReactNode } from 'react'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import { Container } from '@/components/ui/Section'

/** Shell for the long-form pages: privacy, terms and support. */
export default function PageLayout({
  eyebrow,
  title,
  updated,
  updatedLabel = 'Last updated',
  intro,
  actions,
  children,
}: {
  eyebrow?: string
  title: string
  updated?: string
  /** Label before the date; the Malay privacy page passes "Kemas kini terakhir". */
  updatedLabel?: string
  intro?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <>
      <Header />
      <main id="main-content">
        <header className="on-deep bg-deep py-16 sm:py-20">
          <Container className="max-w-3xl text-center">
            <span
              aria-hidden
              className="mx-auto mb-6 block h-[5px] w-16 rounded-full bg-accent"
            />
            {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
            <h1 className="text-3xl leading-tight text-deep-foreground sm:text-5xl">
              {title}
            </h1>
            {intro ? (
              <p className="mx-auto mt-5 max-w-xl leading-relaxed text-deep-muted">
                {intro}
              </p>
            ) : null}
            {actions}
            {updated ? (
              <p className="mt-6 text-sm text-deep-muted">
                {updatedLabel}: {updated}
              </p>
            ) : null}
          </Container>
        </header>

        <Container className="max-w-3xl py-14 sm:py-20">
          <article className="prose-jm">{children}</article>
        </Container>
      </main>
      <Footer />
    </>
  )
}
