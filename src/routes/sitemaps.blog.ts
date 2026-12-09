import { createFileRoute } from '@tanstack/react-router'
import { blogSitemapXml } from '@/lib/blog'
import { postMetas } from '@/lib/blog-posts'

const blogSitemapResponse = () =>
  new Response(blogSitemapXml(postMetas()), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  })

export const Route = createFileRoute('/sitemaps/blog')({
  server: { handlers: { GET: blogSitemapResponse, HEAD: blogSitemapResponse } },
})
