import { createFileRoute } from '@tanstack/react-router'
import { loadStation } from '@/lib/stations-server'
import { stationHead } from '@/lib/station-seo'
import { RestingPage } from '@/components/MasjidPages'
import { MissingStation, StationPageView } from '@/components/StationPages'

/** JM-005: "Masjid dekat Stesen …". 404 unless STATION_PAGES_ENABLED="true". Same pattern as /surau/$slug. */
export const Route = createFileRoute('/stesen/$slug')({
  loader: ({ params }) => loadStation({ data: { slug: params.slug } }),
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => (loaderData ? stationHead(loaderData.page) : { meta: [] }),
  component: Page,
  notFoundComponent: MissingStation,
  errorComponent: RestingPage,
})

function Page() {
  const d = Route.useLoaderData()
  return <StationPageView page={d.page} prayers={d.prayers} mapKey={d.mapKey} wishlist={d.wishlist} />
}
