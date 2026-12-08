import { getRequestHeader } from '@tanstack/react-start/server'
import { getWorkerEnv, type WebEnv } from './worker-env'

/**
 * Server-only reads of the backend's public JM Wishlist endpoints. Shared lists are never cached here (the backend
 * answers `no-store`; a revoked link must stop working at once). The visitor's IP is forwarded as `X-Forwarded-For`
 * so the backend's per-IP limit on share lookups counts visitors, not this Worker. Nothing here logs the code.
 * A backend with WISHLIST_ENABLED off answers 404, so these pages 404 too.
 */
export async function wishlistApiGet(path: string, supplied?: WebEnv): Promise<{ status: number; body: unknown }> {
  const env = supplied ?? (await getWorkerEnv())
  const url = new URL(path, env.JM_API_BASE || 'https://apiv2.jejakmasjid.my').toString()
  const headers = new Headers({ Accept: 'application/json' })
  let ip: string | undefined
  try {
    ip = getRequestHeader('cf-connecting-ip')
  } catch {
    ip = undefined // outside a request (tests)
  }
  if (ip) headers.set('X-Forwarded-For', ip)
  const request = new Request(url, { headers, signal: AbortSignal.timeout(5000), redirect: 'manual' })
  try {
    const response = await (env.JM_API ? env.JM_API.fetch(request) : fetch(request))
    if (response.status !== 200) return { status: response.status, body: null }
    return { status: 200, body: await response.json() }
  } catch {
    return { status: 503, body: null }
  }
}
