import { createFileRoute } from '@tanstack/react-router'
import { AppPage, appPageHead } from '@/components/AppPage'

export const Route = createFileRoute('/muat-turun')({
  head: () => appPageHead('download', 'ms'),
  component: () => <AppPage page="download" locale="ms" />,
})
