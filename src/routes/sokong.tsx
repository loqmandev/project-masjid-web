import { createFileRoute } from '@tanstack/react-router'
import SupportPage, { supportPageHead } from '@/components/SupportPage'
import { loadSupport } from '@/lib/development-support-server'

export const Route = createFileRoute('/sokong')({
  loader: () => loadSupport(),
  head: () => supportPageHead('ms'),
  component: () => <SupportPage locale="ms" chipEnabled={Route.useLoaderData().chipEnabled} />,
})
