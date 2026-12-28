import { amountInSen, isChipCheckout, uuid } from './support-amount'
import { HOME_ALTERNATES } from './i18n'
import { SITE } from './site'
import type { WebEnv } from './worker-env'

const purchaseUrl = 'https://gate.chip-in.asia/api/v1/purchases/'
const maxBodyBytes = 1024
const reply = (status: number, checkout?: string) => Response.json(checkout ? { checkout } : { error: true }, {
  status, headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' },
})

export function chipConfigured(env: WebEnv) {
  return (env.SUPPORT_CHIP_MODE === 'live' || env.SUPPORT_CHIP_MODE === 'test') &&
    !!env.SUPPORT_CHIP_SECRET && !/\s/.test(env.SUPPORT_CHIP_SECRET) &&
    uuid.test(env.SUPPORT_CHIP_BRAND_ID ?? '') && typeof env.SUPPORT_CHIP_LIMITER?.limit === 'function'
}

function allowedHost(env: WebEnv, url: URL) {
  return env.SUPPORT_CHIP_MODE === 'test' ? ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    : [SITE.url, 'https://www.jejakmasjid.my'].includes(url.origin)
}

export function supportEnabled(env: WebEnv, url: URL) {
  // The homepage HTML is shared from the edge cache for every host and port, so in live mode this must not
  // depend on who asked first. The purchase endpoint still checks the exact origin. Test mode is loopback only.
  return chipConfigured(env) && (env.SUPPORT_CHIP_MODE === 'live' || allowedHost(env, url))
}

/** Fixed reason codes only: never the key, the payer's email or CHIP's response body. */
function failed(reason: string, status?: number) {
  console.error('support-chip', reason, status ?? '')
  return reply(502)
}

// Bound streamed bodies too; Content-Length can be absent on a Worker.
async function readBody(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const buffer = new Uint8Array(maxBodyBytes)
  let length = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.byteLength > maxBodyBytes) {
        void reader.cancel().catch(() => {})
        return null
      }
      buffer.set(value, length)
      length += value.byteLength
    }
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, length))) as unknown
  } catch {
    return null
  }
}

export async function supportPurchase(
  request: Request, env: WebEnv, send: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Promise<Response> {
  if (request.method !== 'POST') return reply(405)
  const url = new URL(request.url)
  const test = env.SUPPORT_CHIP_MODE === 'test'
  if (!allowedHost(env, url) || url.search || request.headers.get('Origin') !== url.origin) return reply(403)
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return reply(415)
  if (!chipConfigured(env)) return reply(503)
  const ip = request.headers.get('CF-Connecting-IP') || (test ? 'loopback' : '')
  if (!ip) return reply(403)
  const body = await readBody(request)
  if (!body || typeof body !== 'object' || Object.keys(body).sort().join(',') !== 'amount,email,locale') return reply(400)
  const { amount, email, locale } = body as Record<string, unknown>
  const sen = amountInSen(amount)
  if (sen === null || (locale !== 'ms' && locale !== 'en') || typeof email !== 'string' || email.length > 254 ||
      !/^[^\s@<>\x00-\x1f]+@[^\s@<>\x00-\x1f]+\.[^\s@<>\x00-\x1f]+$/.test(email)) return reply(400)
  try {
    const gate = await env.SUPPORT_CHIP_LIMITER!.limit({ key: `development:${ip}` })
    if (!gate.success) return reply(429)
  } catch {
    console.error('support-chip', 'limiter')
    return reply(503)
  }

  // CHIP hosts the payment and the result. No app entitlements, stored donor records,
  // arbitrary return targets or success claims based on the browser coming back.
  try {
    const response = await send(purchaseUrl, {
      // 'manual', not 'error': the Workers runtime throws on 'error' at this compatibility date, before sending
      // anything. A redirect is then a 3xx, which the ok check below rejects.
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(9000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.SUPPORT_CHIP_SECRET}` },
      body: JSON.stringify({
        brand_id: env.SUPPORT_CHIP_BRAND_ID,
        client: { email },
        purchase: { currency: 'MYR', products: [{ name: 'Jejak Masjid development support', price: sen }] },
        force_recurring: false, send_receipt: true,
        cancel_redirect: `${SITE.url}${HOME_ALTERNATES[locale]}#sokong`,
      }),
    })
    if (!response.ok) return failed('status', response.status)
    const created = await response.json() as {
      id?: string; checkout_url?: string; brand_id?: string; status?: string; is_test?: boolean
      purchase?: { currency?: string; total?: number }
    }
    // Name the fields that differ, never their values: this check once refused every genuine live purchase.
    const wrong = Object.entries({
      url: !isChipCheckout(created?.checkout_url) || created.checkout_url.split('/')[4] !== created.id,
      brand: created?.brand_id !== env.SUPPORT_CHIP_BRAND_ID, status: created?.status !== 'created', test: created?.is_test !== test,
      currency: created?.purchase?.currency !== 'MYR', total: created?.purchase?.total !== sen,
    }).flatMap(([field, differs]) => differs ? field : [])
    if (wrong.length) return failed(`mismatch:${wrong.join()}`, response.status)
    return reply(200, created.checkout_url)
  } catch (error) {
    return failed(error instanceof Error ? error.name : 'unknown')
  }
}
