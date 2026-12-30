import { createFileRoute } from '@tanstack/react-router'
import { AppPage, appPageHead } from '@/components/AppPage'

export const Route = createFileRoute('/en_/jejak-ibadah')({
  head: () => appPageHead('ibadah', 'en'),
  component: () => <AppPage page="ibadah" locale="en" />,
})
