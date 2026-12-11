import { createFileRoute } from '@tanstack/react-router'
import About, { aboutHead } from '@/components/About'
import { requireAboutPage } from '@/lib/about-server'
import { MissingStation } from '@/components/StationPages'

/** Built but unpublished: 404 unless ABOUT_PAGE_ENABLED="true". Not linked, not in the sitemap. */
export const Route = createFileRoute('/en_/about')({
  loader: () => requireAboutPage(),
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: () => aboutHead('en'),
  component: () => <About locale="en" />,
  notFoundComponent: MissingStation,
})
