import { createFileRoute, redirect } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { APP_STORE_URL, PLAY_STORE_URL } from '@/lib/site'

const FALLBACK_URL = '/muat-turun'

const getRedirectUrl = createServerFn({ method: 'GET' })
  .handler(async () => {
    const { getRequest } = await import('@tanstack/react-start/server')
    const request = getRequest()
    const userAgent = request.headers.get('user-agent') || ''

    if (/iPad|iPhone|iPod/.test(userAgent)) {
      return APP_STORE_URL
    } else if (/Android/.test(userAgent)) {
      return PLAY_STORE_URL
    }
    return FALLBACK_URL
  })

export const Route = createFileRoute('/download')({
  loader: async () => {
    const redirectUrl = await getRedirectUrl()
    throw redirect({
      href: redirectUrl,
      statusCode: 302,
      reloadDocument: true,
    })
  },
})
