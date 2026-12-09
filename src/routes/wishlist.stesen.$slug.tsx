import { createFileRoute } from '@tanstack/react-router'

import {
  MissingWishlist,
  NoAppSteps,
  OpenInAppButton,
  PlaceList,
  WishlistHeading,
  WishlistShell,
  WishlistUnavailable,
  wishlistHead,
} from '@/components/WishlistPages'
import { loadStationTemplate } from '@/lib/wishlist-server'
import { placeCountLabel } from '@/lib/wishlist'

/**
 * Hands a station template to the app (JM-008, SPEC_jm-wishlist.md §6): "Simpan ke JM Wishlist" on the station page
 * and the blog link here. noindex only (no canonical); the indexable page is /stesen/<slug> (JM-005).
 */
export const Route = createFileRoute('/wishlist/stesen/$slug')({
  loader: ({ params }) => loadStationTemplate({ data: { slug: params.slug } }),
  headers: () => ({ 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex' }),
  head: ({ loaderData }) =>
    wishlistHead({
      title: loaderData ? loaderData.template.name : 'JM Wishlist',
      description: 'Masjid dan surau dalam jarak berjalan kaki dari stesen. Simpan senarai ini ke JM Wishlist.',
      robots: 'noindex, follow',
    }),
  component: StationTemplatePage,
  notFoundComponent: () => <MissingWishlist kind="template" />,
  errorComponent: WishlistUnavailable,
})

function StationTemplatePage() {
  const { template } = Route.useLoaderData()
  return (
    <WishlistShell>
      <WishlistHeading
        title={template.name}
        subtitle={`${placeCountLabel(template.places.length)} dalam 15 minit berjalan kaki dari Stesen ${template.station.name}.`}
      />
      <OpenInAppButton source="station" refValue={template.station.slug} label="Simpan ke JM Wishlist" />
      <div className="mx-auto mt-10 max-w-md">
        <PlaceList places={template.places} showWalk />
      </div>
      <p className="mt-8 text-muted-foreground">
        <a href={`/stesen/${template.station.slug}`} className="font-semibold text-foreground underline">
          Lihat halaman Stesen {template.station.name}
        </a>
      </p>
      <NoAppSteps />
    </WishlistShell>
  )
}
