import { createFileRoute } from '@tanstack/react-router'

import {
  MissingWishlist,
  NoAppSteps,
  OpenInAppButton,
  PlaceList,
  ShareCodeBlock,
  WishlistHeading,
  WishlistShell,
  WishlistUnavailable,
  wishlistHead,
} from '@/components/WishlistPages'
import { loadSharedWishlist } from '@/lib/wishlist-server'
import { placeCountLabel } from '@/lib/wishlist'

/**
 * A JM Wishlist someone shared (JM-008, SPEC_jm-wishlist.md §3, §6). The list is fetched server-side and shown: name
 * and masjids only, never the owner, ticks or visits. Live: it shows the list as it is now; a revoked code is a 404.
 * noindex, no-store, no-referrer, no canonical. The code is never logged.
 */
export const Route = createFileRoute('/wishlist/$code')({
  loader: ({ params }) => loadSharedWishlist({ data: { code: params.code } }),
  headers: () => ({
    'Cache-Control': 'private, no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
  }),
  head: ({ loaderData }) =>
    wishlistHead({
      title: loaderData ? loaderData.list.name : 'JM Wishlist',
      description: 'Senarai masjid yang dikongsi di Jejak Masjid. Simpan ke JM Wishlist anda dan tandakan setiap lawatan.',
      robots: 'noindex, nofollow',
      referrer: true,
    }),
  component: SharedWishlistPage,
  notFoundComponent: () => <MissingWishlist kind="share" />,
  errorComponent: WishlistUnavailable,
})

function SharedWishlistPage() {
  const { code, list } = Route.useLoaderData()
  return (
    <WishlistShell>
      <WishlistHeading title={list.name} subtitle={`${placeCountLabel(list.masjids.length)} dalam senarai ini.`} />
      <OpenInAppButton source="share" refValue={code} label="Buka dalam app" />
      {list.masjids.length ? (
        <div className="mx-auto mt-10 max-w-md">
          <PlaceList places={list.masjids} />
        </div>
      ) : null}
      <ShareCodeBlock code={code} />
      <NoAppSteps code={code} />
    </WishlistShell>
  )
}
