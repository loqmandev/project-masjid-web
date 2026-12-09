import { createFileRoute } from '@tanstack/react-router'
import { loadLine } from '@/lib/stations-server'
import { lineHeadTags } from '@/lib/station-seo'
import { islandFromStash, stashIsland } from '@/lib/island'
import { RestingPage } from '@/components/MasjidPages'
import { LinePageView, MissingStation } from '@/components/StationPages'

/**
 * JM-005: "Masjid & Surau sepanjang laluan …", the masjid-hopping page. 404 unless STATION_PAGES_ENABLED="true".
 * The body is a static island: during SSR its HTML is stashed (lib/island.ts) rather than put in the loader data, so it
 * is sent once; a client-side navigation gets it in the loader data.
 */
export const Route = createFileRoute('/laluan/$code')({
  loader: async ({ params }) => {
    const d = await loadLine({ data: { code: params.code } })
    if (typeof document === 'undefined') return { head: d.head, html: null, island: stashIsland(d.html) }
    return { head: d.head, html: d.html, island: null }
  },
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => (loaderData ? lineHeadTags(loaderData.head) : { meta: [] }),
  component: Page,
  notFoundComponent: MissingStation,
  errorComponent: RestingPage,
})

function Page() {
  const d = Route.useLoaderData()
  return <LinePageView html={d.html ?? islandFromStash(d.island)} />
}
