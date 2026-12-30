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
      <main id="main-content" className="jm-interior jm-document">
        <header className="jm-paper">
          <Container className="jm-reading">
            {eyebrow ? <p className="eyebrow mb-3">{eyebrow}</p> : null}
            <h1 className="jm-display">
              {title}
            </h1>
            {intro ? (
              <p className="mt-5 max-w-xl text-lg leading-relaxed">
                {intro}
              </p>
            ) : null}
            {actions}
            {updated ? (
              <p className="mt-6 text-sm text-muted-foreground">
                {updatedLabel}: {updated}
              </p>
            ) : null}
          </Container>
        </header>

        <Container className="jm-reading py-10 sm:py-16">
          <article className="prose-jm">{children}</article>
        </Container>
      </main>
      <Footer />
    </>
  )
}
