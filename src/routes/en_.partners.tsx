import { createFileRoute } from '@tanstack/react-router'
import Partners, { partnersHead } from '@/components/Partners'
import { loadPublicStats } from '@/lib/public-stats-server'

export const Route = createFileRoute('/en_/partners')({
  loader: () => loadPublicStats(),
  head: () => partnersHead('en'),
  component: () => <Partners locale="en" stats={Route.useLoaderData()} />,
})
