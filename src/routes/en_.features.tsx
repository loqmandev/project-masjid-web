import { createFileRoute } from '@tanstack/react-router'
import { AppPage, appPageHead } from '@/components/AppPage'

export const Route = createFileRoute('/en_/features')({
  head: () => appPageHead('features', 'en'),
  component: () => <AppPage page="features" locale="en" />,
})
