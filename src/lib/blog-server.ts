import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { type BlogEnv, blogFlags, gateBlocks, parseMarkdown } from './blog'
import { getPost, getStationData, postMetas } from './blog-posts'
import { stationPostView } from './station-post'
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
      return { meta: { ...meta, dateModified: data.updated }, blocks: [], stations: stationPostView(data, f) }
    }
    return { meta, blocks: gateBlocks(parseMarkdown(body), f), stations: null }
  })
