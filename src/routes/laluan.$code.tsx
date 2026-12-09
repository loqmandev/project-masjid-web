import { createFileRoute } from '@tanstack/react-router'
import { loadLine } from '@/lib/stations-server'
import { lineHead } from '@/lib/station-seo'
import { RestingPage } from '@/components/MasjidPages'
import { LinePageView, MissingStation } from '@/components/StationPages'

/** JM-005: "Masjid sepanjang laluan …", the masjid-hopping page. 404 unless STATION_PAGES_ENABLED="true". */
export const Route = createFileRoute('/laluan/$code')({
  loader: ({ params }) => loadLine({ data: { code: params.code } }),
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => (loaderData ? lineHead(loaderData.page) : { meta: [] }),
  component: Page,
  notFoundComponent: MissingStation,
  errorComponent: RestingPage,
})

function Page() {
  const d = Route.useLoaderData()
  return <LinePageView page={d.page} wishlist={d.wishlist} />
}
