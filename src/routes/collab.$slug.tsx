import { createFileRoute } from '@tanstack/react-router'

import { CollabBody, CollabShell, CollabUnavailable, MissingCollab, useCollabOpenBeacon } from '@/components/CollabPage'
import { collabRef } from '@/lib/collab'
import { loadCollabPage, recordCollabOpen } from '@/lib/collab-server'
import { seo } from '@/lib/seo'

/**
 * Collab fallback page (JM-044, gsd SPEC_collab-tracking-links §6.2): what a partner's tracking link or poster QR
 * (`/collab/<slug>?ref=<code>`) shows when the app is not installed. Data from the public intro, read server-side.
 * The open beacon runs in the browser once per page load and goes through this Worker. noindex; the canonical drops
 * the ref. Unknown, unpublished or suspended Collab (or backend COLLAB_ENABLED off) = 404 page.
 */
export const Route = createFileRoute('/collab/$slug')({
  // TanStack parses search values as JSON, so an all-digit code arrives as a number.
  validateSearch: (search: Record<string, unknown>): { ref?: string } => {
    const raw = typeof search.ref === 'number' ? String(search.ref) : search.ref
    const ref = collabRef(raw)
    return ref ? { ref } : {}
  },
  loader: ({ params }) => loadCollabPage({ data: { slug: params.slug } }),
  headers: () => ({
    'Cache-Control': 'public, max-age=60',
    'X-Robots-Tag': 'noindex, nofollow',
  }),
  head: ({ loaderData, params }) =>
    seo({
      title: loaderData?.collab.title ?? 'Collab',
      description: loaderData?.collab.tagline ?? 'A Jejak Masjid Collab. Open this link on your phone to join.',
      path: `/collab/${params.slug}`,
      noindex: true,
    }),
  component: CollabRoute,
  notFoundComponent: MissingCollab,
  errorComponent: CollabUnavailable,
})

const sendOpen = (data: { slug: string; ref: string }) => recordCollabOpen({ data })

function CollabRoute() {
  const { collab } = Route.useLoaderData()
  const { ref } = Route.useSearch()
  useCollabOpenBeacon(collab.slug, ref ?? null, sendOpen)
  return (
    <CollabShell>
      <CollabBody collab={collab} refCode={ref ?? null} />
    </CollabShell>
  )
}
