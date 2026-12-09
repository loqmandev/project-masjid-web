import { type BlogPost, parsePost } from './blog'

/** Every post in `src/content/blog/*.md`, bundled at build time (no runtime file or network read). */
const files = import.meta.glob('../content/blog/*.md', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

export const POSTS: BlogPost[] = Object.entries(files)
  .map(([path, raw]) => parsePost(path.replace(/^.*\/([^/]+)\.md$/, '$1'), raw))
  .sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.slug.localeCompare(b.slug))

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug)

/** Front matter only, for the index, sitemap and JSON-LD (keeps the bodies out of those payloads). */
export const postMetas = () => POSTS.map(({ body: _body, ...meta }) => meta)
