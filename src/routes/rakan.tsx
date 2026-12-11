import { createFileRoute } from '@tanstack/react-router'
import Partners, { partnersHead } from '@/components/Partners'
import { loadPublicStats } from '@/lib/public-stats-server'

export const Route = createFileRoute('/rakan')({
  loader: () => loadPublicStats(),
  head: () => partnersHead('ms'),
  component: () => <Partners locale="ms" stats={Route.useLoaderData()} />,
})
