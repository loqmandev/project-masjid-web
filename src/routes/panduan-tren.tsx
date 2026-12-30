import { createFileRoute } from '@tanstack/react-router'
import RailGuide from '@/components/RailGuide'
import { loadRailGuide } from '@/lib/rail-guide-server'
import { seo } from '@/lib/seo'

export const Route = createFileRoute('/panduan-tren')({
  loader: () => loadRailGuide(),
  head: () => seo({
    title: 'Panduan tren Lembah Klang',
    description: 'Cari stesen atau pilih laluan tren untuk melihat masjid dan surau dalam 15 minit berjalan kaki dari stesen.',
    path: '/panduan-tren',
  }),
  component: RailPage,
})

function RailPage() {
  return <RailGuide data={Route.useLoaderData()} />
}
