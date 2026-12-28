import { createFileRoute } from '@tanstack/react-router'
import Homepage, { homepageHead } from '@/components/Homepage'
import { loadHomepage } from '@/lib/homepage-server'

export const Route = createFileRoute('/')({
  loader: () => loadHomepage(),
  head: () => homepageHead('ms'),
  component: HomePage,
})

function HomePage() {
  const { stats, chipEnabled } = Route.useLoaderData()
  return <Homepage locale="ms" stats={stats} chipEnabled={chipEnabled} />
}
