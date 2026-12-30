import { createFileRoute } from '@tanstack/react-router'
import { AppPage, appPageHead } from '@/components/AppPage'

export const Route = createFileRoute('/jejak-ibadah')({
  head: () => appPageHead('ibadah', 'ms'),
  component: () => <AppPage page="ibadah" locale="ms" />,
})
