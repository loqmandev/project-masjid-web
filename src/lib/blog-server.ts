import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { type BlogEnv, blogFlags, gateBlocks, parseMarkdown } from './blog'
import { getPost, postMetas } from './blog-posts'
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
    return { meta, blocks: gateBlocks(parseMarkdown(body), await flags()) }
  })
