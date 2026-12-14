import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { notFound } from '@tanstack/react-router'
import { fetchCollabPage, sendCollabRefOpen } from './collab-api'

/** Collab fallback page loader (JM-044). 404 page for unknown/unpublished Collabs; error page (no-store) otherwise. */
export const loadCollabPage = createServerFn({ method: 'GET' })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    const result = await fetchCollabPage(data.slug)
    if (result.status === 'not_found') throw notFound()
    if (result.status !== 'ok') {
      setResponseHeader('Cache-Control', 'no-store')
      throw new Error('JM_API_UNAVAILABLE')
    }
    return { collab: result.collab }
  })

/** The page's open beacon: the browser calls this once per page load, this Worker forwards it to the backend. */
export const recordCollabOpen = createServerFn({ method: 'POST' })
  .inputValidator((data: { slug: string; ref: string }) => ({ slug: String(data?.slug ?? ''), ref: String(data?.ref ?? '') }))
  .handler(async ({ data }) => {
    await sendCollabRefOpen(data.slug, data.ref)
    return null
  })
