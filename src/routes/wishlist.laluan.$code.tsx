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
import { placeCounts } from '@/lib/stations'
import { loadLineTemplate } from '@/lib/wishlist-server'

/**
 * Hands a line template to the app (JM-008, SPEC_jm-wishlist.md §6): stations in line order, each with its masjids by
 * walk time (masjid, then surau; owner 9 Dec 2026). noindex only (no canonical); the indexable page is /laluan/<code> (JM-005).
 */
export const Route = createFileRoute('/wishlist/laluan/$code')({
  loader: ({ params }) => loadLineTemplate({ data: { code: params.code } }),
  headers: () => ({ 'Cache-Control': 'public, max-age=300', 'X-Robots-Tag': 'noindex' }),
  head: ({ loaderData }) =>
    wishlistHead({
      title: loaderData ? loaderData.template.name : 'JM Wishlist',
      description: 'Masjid dan surau sepanjang laluan, stesen demi stesen. Simpan senarai ini ke JM Wishlist.',
      robots: 'noindex, follow',
    }),
  component: LineTemplatePage,
  notFoundComponent: () => <MissingWishlist kind="template" />,
  errorComponent: WishlistUnavailable,
})

function LineTemplatePage() {
  const { template } = Route.useLoaderData()
  return (
    <WishlistShell>
      <WishlistHeading
        title={template.name}
        subtitle={`${placeCounts(template.stations.flatMap((s) => s.places)) || '0 masjid'} di ${template.stations.length} stesen, dalam 15 minit berjalan kaki.`}
      />
      <OpenInAppButton source="line" refValue={template.line.code} label="Simpan ke JM Wishlist" />
      {template.dropped > 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          Senarai ini memuatkan 100 yang pertama. {template.dropped} lagi di stesen seterusnya tidak dimasukkan.
        </p>
      ) : null}
      <div className="mx-auto mt-10 max-w-md space-y-8 text-left">
        {template.stations.map((s) => (
          <section key={s.slug}>
            <h2 className="mb-3 text-lg leading-tight text-foreground">Stesen {s.name}</h2>
            <PlaceList places={s.places} showWalk />
          </section>
        ))}
      </div>
      <p className="mt-8 text-muted-foreground">
        <a href={`/laluan/${template.line.code.toLowerCase()}`} className="font-semibold text-foreground underline">
          Lihat halaman {template.line.name}
        </a>
      </p>
      <NoAppSteps />
    </WishlistShell>
  )
}
