import { createFileRoute } from '@tanstack/react-router'
import { loadMasjid } from '@/lib/masjid-server'
import { masjidSeo } from '@/lib/masjid-seo'
import { jsonLdScript, mosqueJsonLd, venueBreadcrumbJsonLd } from '@/lib/jsonld'
import {
  MasjidPage,
  MissingMasjid,
  RestingPage,
} from '@/components/MasjidPages'
export const Route = createFileRoute('/masjid/$slug')({
  loader: ({ params }) => loadMasjid({ data: { slug: params.slug } }),
  headers: () => ({ 'Cache-Control': 'no-store' }),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [] }
    const breadcrumb = venueBreadcrumbJsonLd(loaderData.page)
    return {
      ...masjidSeo(loaderData.page, loaderData.ajk, loaderData.guide),
      scripts: [
        {
          type: 'application/ld+json',
          children: jsonLdScript(
            mosqueJsonLd(
              loaderData.page,
              loaderData.ajk,
              loaderData.facilityCatalogue,
            ),
          ),
        },
        ...(breadcrumb
          ? [{ type: 'application/ld+json', children: jsonLdScript(breadcrumb) }]
          : []),
      ],
    }
  },
  component: Page,
  notFoundComponent: MissingMasjid,
  errorComponent: RestingPage,
})
function Page() {
  const d = Route.useLoaderData()
  return (
    <MasjidPage
      page={d.page}
      prayers={d.prayers}
      ajk={d.ajk}
      mapKey={d.mapKey}
      reviews={d.reviews}
      facilityCatalogue={d.facilityCatalogue}
      nearestStations={d.nearestStations}
      guide={d.guide}
    />
  )
}
