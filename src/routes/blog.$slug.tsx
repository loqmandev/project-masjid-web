import { createFileRoute } from '@tanstack/react-router'
import { BlogMarkdown } from '@/components/BlogMarkdown'
import { StationPost } from '@/components/StationPost'
import PageLayout from '@/components/PageLayout'
import { blogPostPath, blogPostingJsonLd, formatMalayDate } from '@/lib/blog'
import { loadBlogPost } from '@/lib/blog-server'
import { jsonLdScript } from '@/lib/jsonld'
import { stationPostJsonLd } from '@/lib/station-post'
import { seo } from '@/lib/seo'

/** A blog post (JM-006): markdown from src/content/blog, gated links/buttons resolved in the loader. */
export const Route = createFileRoute('/blog/$slug')({
  loader: ({ params }) => loadBlogPost({ data: { slug: params.slug } }),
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
    return {
      ...head,
      scripts: [
        {
          type: 'application/ld+json',
          children: jsonLdScript(stations ? stationPostJsonLd(meta, stations) : blogPostingJsonLd(meta)),
        },
      ],
    }
  },
  component: BlogPostPage,
  notFoundComponent: MissingPost,
})

function BlogPostPage() {
  const { meta, blocks, stations } = Route.useLoaderData()
  if (stations) return <StationPost meta={meta} view={stations} />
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
