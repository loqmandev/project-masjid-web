import { createFileRoute } from '@tanstack/react-router'
import { AppPage, appPageHead } from '@/components/AppPage'

export const Route = createFileRoute('/en_/download')({
  head: () => appPageHead('download', 'en'),
  component: () => <AppPage page="download" locale="en" />,
})
