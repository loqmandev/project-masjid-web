import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { notFound } from '@tanstack/react-router'
import { wishlistApiGet } from './wishlist-api'
import {
  normalizeLineCode,
  normalizeShareCode,
  validStationSlug,
  validateLineTemplate,
  validateSharedWishlist,
  validateStationTemplate,
} from './wishlist'

function unavailable(): never {
  setResponseHeader('Cache-Control', 'no-store')
  throw new Error('JM_API_UNAVAILABLE')
}

export const loadSharedWishlist = createServerFn({ method: 'GET' })
  .inputValidator((data: { code: string }) => data)
  .handler(async ({ data }) => {
    const code = normalizeShareCode(data.code)
    if (!code) throw notFound()
    const r = await wishlistApiGet(`/api/public/wishlists/share/${code}`)
    if (r.status === 404) throw notFound()
    const list = r.status === 200 ? validateSharedWishlist(r.body) : null
    if (!list) return unavailable()
    return { code, list }
  })

export const loadStationTemplate = createServerFn({ method: 'GET' })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    if (!validStationSlug(data.slug)) throw notFound()
    const r = await wishlistApiGet(`/api/public/wishlists/template/station/${data.slug}`)
    if (r.status === 404) throw notFound()
    const template = r.status === 200 ? validateStationTemplate(r.body) : null
    if (!template) return unavailable()
    return { template }
  })

export const loadLineTemplate = createServerFn({ method: 'GET' })
  .inputValidator((data: { code: string }) => data)
  .handler(async ({ data }) => {
    const code = normalizeLineCode(data.code)
    if (!code) throw notFound()
    const r = await wishlistApiGet(`/api/public/wishlists/template/line/${code}`)
    if (r.status === 404) throw notFound()
    const template = r.status === 200 ? validateLineTemplate(r.body) : null
    if (!template) return unavailable()
    return { template }
  })
