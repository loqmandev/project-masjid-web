import { createFileRoute } from '@tanstack/react-router'
import { BlogMarkdown } from '@/components/BlogMarkdown'
import { StationPost } from '@/components/StationPost'
import PageLayout from '@/components/PageLayout'
import { blogPostPath, blogPostingJsonLd, formatMalayDate } from '@/lib/blog'
import { loadBlogPost, loadStationPostHtml } from '@/lib/blog-server'
import { jsonLdScript } from '@/lib/jsonld'
import { seo } from '@/lib/seo'

/** A blog post (JM-006): markdown from src/content/blog, gated links/buttons resolved in the loader. */
export const Route = createFileRoute('/blog/$slug')({
  loader: async ({ params }) => {
    const post = await loadBlogPost({ data: { slug: params.slug } })
    // Station post: the server renders the body in place (static island). Only a client-side navigation fetches it.
    if (post.stations && typeof document !== 'undefined')
      return { ...post, html: await loadStationPostHtml({ data: { slug: params.slug } }) }
    return { ...post, html: undefined }
  },
  // A hash change (the station post's #kj line links) must not re-run the loader: that would re-fetch and re-mount the
  // static island. A different slug is a new match and still loads.
  shouldReload: false,
  headers: () => ({ 'Cache-Control': 'public, max-age=300' }),
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [] }
    const { meta, stations } = loaderData
    const head = seo({
      title: meta.title,
      description: meta.description,
      path: blogPostPath(meta.slug),
      type: 'article',
      // The station post's title is the search title as planned (47 characters); no brand suffix.
      brand: !stations,
    })
    // The station post's JSON-LD is part of its body island (station-post-html.ts), so it is sent once.
    if (stations) return head
    return { ...head, scripts: [{ type: 'application/ld+json', children: jsonLdScript(blogPostingJsonLd(meta)) }] }
  },
  component: BlogPostPage,
  notFoundComponent: MissingPost,
})

function BlogPostPage() {
  const { meta, blocks, stations, html } = Route.useLoaderData()
  if (stations) return <StationPost slug={meta.slug} flags={stations.flags} html={html} />
  return (
    <PageLayout
      eyebrow="Blog"
      title={meta.title}
      intro={<time dateTime={meta.datePublished}>{formatMalayDate(meta.datePublished)}</time>}
    >
      <BlogMarkdown blocks={blocks} />
    </PageLayout>
  )
}

function MissingPost() {
  return (
    <PageLayout eyebrow="Blog" title="Catatan ini tiada">
      <p>
        Pautan ini mungkin sudah berubah. <a href="/blog">Lihat semua catatan</a>.
      </p>
    </PageLayout>
  )
}
