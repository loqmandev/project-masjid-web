import { getRequestHeader } from '@tanstack/react-start/server'
import { getWorkerEnv, type WebEnv } from './worker-env'
import { collabRef, isCollabSlug, validateCollabIntro, type CollabPage } from './collab'

/**
 * Server-only backend calls for the Collab fallback page (JM-044). Same transport as the JM Wishlist pages: through
 * the `JM_API` service binding (backend entrypoint `WebGateway`) the visitor IP goes in `X-JM-Client-IP`, so the
 * backend's ref-open limit (10 per hour per IP and link) counts visitors. Over the public URL no IP is sent and every
 * visitor shares this Worker's bucket. The backend sends no CORS headers for `ref-open`, which is why the browser
 * beacon comes through this Worker. Nothing here logs the slug or the ref.
 */
async function collabFetch(path: string, init: { method: 'GET' | 'POST'; body?: unknown }, supplied?: WebEnv) {
  const env = supplied ?? (await getWorkerEnv())
  const url = new URL(path, env.JM_API_BASE || 'https://apiv2.jejakmasjid.my').toString()
  const headers = new Headers({ Accept: 'application/json' })
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  let ip: string | undefined
  try {
    ip = getRequestHeader('cf-connecting-ip')
  } catch {
    ip = undefined // outside a request (tests)
  }
  if (ip && env.JM_API) headers.set('X-JM-Client-IP', ip)
  const request = new Request(url, {
    method: init.method,
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(5000),
    redirect: 'manual',
  })
  return env.JM_API ? env.JM_API.fetch(request) : fetch(request)
}

/**
 * The public intro, reduced to what the page shows. `not_found` for an unknown, unpublished or suspended Collab and
 * while the backend's COLLAB_ENABLED is off (the backend answers 404 then too); `unavailable` for anything else.
 */
export async function fetchCollabPage(
  slug: string,
  supplied?: WebEnv,
): Promise<{ status: 'ok'; collab: CollabPage } | { status: 'not_found' | 'unavailable' }> {
  if (!isCollabSlug(slug)) return { status: 'not_found' }
  try {
    const response = await collabFetch(`/api/collabs/${slug}/intro`, { method: 'GET' }, supplied)
    if (response.status === 404) return { status: 'not_found' }
    if (response.status !== 200) return { status: 'unavailable' }
    const collab = validateCollabIntro(await response.json(), slug)
    return collab ? { status: 'ok', collab } : { status: 'unavailable' }
  } catch {
    return { status: 'unavailable' }
  }
}

/** Forwards one open (`surface: 'web'`). Never throws; a malformed slug or ref is dropped here without a call. */
export async function sendCollabRefOpen(slug: string, ref: string, supplied?: WebEnv): Promise<void> {
  const code = collabRef(ref)
  if (!isCollabSlug(slug) || !code) return
  try {
    await collabFetch(`/api/collabs/${slug}/ref-open`, { method: 'POST', body: { ref: code, surface: 'web' } }, supplied)
  } catch {
    /* Best effort: a lost open must never affect the page. */
  }
}
