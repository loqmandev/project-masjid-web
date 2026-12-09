import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { type BlogEnv, blogFlags, gateBlocks, parseMarkdown } from './blog'
import { getPost, getStationData, postMetas } from './blog-posts'
import { renderStationPostHtml } from './station-post-html'
import { getWorkerEnv } from './worker-env'

async function flags() {
  return blogFlags((await getWorkerEnv()) as BlogEnv)
}

export const loadBlogIndex = createServerFn({ method: 'GET' }).handler(async () => ({ posts: postMetas() }))

/** The post with its body parsed and gated by STATION_PAGES_ENABLED / WISHLIST_APP_LINKS on the server. */
export const loadBlogPost = createServerFn({ method: 'GET' })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    const post = getPost(data.slug)
    if (!post) throw notFound()
    const { body, ...meta } = post
    const f = await flags()
    if (meta.layout === 'stations') {
      const data = getStationData(meta.slug)
      if (!data) throw notFound()
      // dateModified follows the data, so the visible date and the JSON-LD agree.
      // The body and its JSON-LD are not in the loader data (they would be sent twice): the page renders them as a
      // static island (StationPost, station-post-html.ts).
      return { meta: { ...meta, dateModified: data.updated }, blocks: [], stations: { flags: f } }
    }
    return { meta, blocks: gateBlocks(parseMarkdown(body), f), stations: null }
  })

/** The station post body as HTML, for a client-side navigation to the post (a full page load renders it in place). */
export const loadStationPostHtml = createServerFn({ method: 'GET' })
  .inputValidator((data: { slug: string }) => data)
  .handler(async ({ data }) => {
    const html = renderStationPostHtml(data.slug, await flags())
    if (html === null) throw notFound()
    return html
  })
