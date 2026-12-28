import { createFileRoute } from '@tanstack/react-router'
import Homepage, { homepageHead } from '@/components/Homepage'
import { loadHomepage } from '@/lib/homepage-server'

export const Route = createFileRoute('/en')({
  loader: () => loadHomepage(),
  head: () => homepageHead('en'),
  component: HomePage,
})

function HomePage() {
  const { stats, chipEnabled } = Route.useLoaderData()
  return <Homepage locale="en" stats={stats} chipEnabled={chipEnabled} />
}
