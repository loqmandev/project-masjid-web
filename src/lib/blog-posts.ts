import { type BlogPost, parsePost } from './blog'
import type { StationPostData } from './station-post'

/** Every post in `src/content/blog/*.md`, bundled at build time (no runtime file or network read). */
const files = import.meta.glob('../content/blog/*.md', { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>

export const POSTS: BlogPost[] = Object.entries(files)
  .map(([path, raw]) => parsePost(path.replace(/^.*\/([^/]+)\.md$/, '$1'), raw))
  .sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.slug.localeCompare(b.slug))

export const getPost = (slug: string) => POSTS.find((p) => p.slug === slug)

/** Station data for `layout: stations` posts (`src/content/blog/<slug>.stations.json`), bundled at build time. */
const stationFiles = import.meta.glob('../content/blog/*.stations.json', { import: 'default', eager: true }) as Record<
  string,
  StationPostData
>
export const getStationData = (slug: string): StationPostData | undefined =>
  Object.entries(stationFiles).find(([path]) => path.endsWith(`/${slug}.stations.json`))?.[1]

/** Front matter only, for the index, sitemap and JSON-LD (keeps the bodies out of those payloads). */
export const postMetas = () => POSTS.map(({ body: _body, ...meta }) => meta)
