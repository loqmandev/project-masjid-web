import { createFileRoute } from '@tanstack/react-router'
import { AppPage, appPageHead } from '@/components/AppPage'

export const Route = createFileRoute('/ciri')({
  head: () => appPageHead('features', 'ms'),
  component: () => <AppPage page="features" locale="ms" />,
})
