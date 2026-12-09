import { createFileRoute } from '@tanstack/react-router'
import PageLayout from '@/components/PageLayout'
import { BLOG_PATH, blogIndexJsonLd, blogPostPath, formatMalayDate } from '@/lib/blog'
import { loadBlogIndex } from '@/lib/blog-server'
import { jsonLdScript } from '@/lib/jsonld'
import { seo } from '@/lib/seo'

/** Blog index (JM-006). Malay, like the posts. */
export const Route = createFileRoute('/blog/')({
  loader: () => loadBlogIndex(),
  headers: () => ({ 'Cache-Control': 'public, max-age=300' }),
  head: ({ loaderData }) => ({
    ...seo({
      title: 'Blog',
      path: BLOG_PATH,
      description: 'Catatan dan panduan Jejak Masjid untuk singgah ke masjid dalam perjalanan seharian.',
    }),
    scripts: loaderData ? [{ type: 'application/ld+json', children: jsonLdScript(blogIndexJsonLd(loaderData.posts)) }] : [],
  }),
  component: BlogIndexPage,
})

function BlogIndexPage() {
  const { posts } = Route.useLoaderData()
  return (
    <PageLayout eyebrow="Blog" title="Catatan Jejak Masjid" intro="Panduan ringkas untuk singgah ke masjid dalam perjalanan seharian.">
      {posts.map((p) => (
        <section key={p.slug}>
          <h2>
            <a href={blogPostPath(p.slug)}>{p.title}</a>
          </h2>
          <p className="text-sm">
            <time dateTime={p.datePublished}>{formatMalayDate(p.datePublished)}</time>
          </p>
          <p>{p.description}</p>
        </section>
      ))}
    </PageLayout>
  )
}
