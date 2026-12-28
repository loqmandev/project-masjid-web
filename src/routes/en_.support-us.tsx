import { createFileRoute } from '@tanstack/react-router'
import SupportPage, { supportPageHead } from '@/components/SupportPage'
import { loadSupport } from '@/lib/development-support-server'

/** Contributions. App help stays at /support. */
export const Route = createFileRoute('/en_/support-us')({
  loader: () => loadSupport(),
  head: () => supportPageHead('en'),
  component: () => <SupportPage locale="en" chipEnabled={Route.useLoaderData().chipEnabled} />,
})
