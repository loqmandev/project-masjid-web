import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { StationPostBody } from '@/components/StationPost'
import type { BlogFlags } from './blog'
import { getPost, getStationData } from './blog-posts'
import { jsonLdScript } from './jsonld'
import { stationPostJsonLd, stationPostLd, stationPostView } from './station-post'

/**
 * Server only: the JM-006 station post body as static HTML (the page's island), followed by its JSON-LD. Plain markup,
 * no React ids, so the client keeps it as is. The JSON-LD sits in the island rather than in head() so it is sent once
 * (head() runs on the client too, which would put its data in the loader payload as well). Null for a slug without
 * station data.
 */
export function renderStationPostHtml(slug: string, flags: BlogFlags): string | null {
  const post = getPost(slug)
  const data = getStationData(slug)
  if (!post || !data) return null
  const { body: _body, ...meta } = post
  const view = stationPostView(data, flags)
  const ld = jsonLdScript(stationPostJsonLd({ ...meta, dateModified: data.updated }, stationPostLd(view)))
  return (
    renderToStaticMarkup(createElement(StationPostBody, { meta, view })) +
    `<script type="application/ld+json">${ld}</script>`
  )
}
