import { SITE, absoluteUrl } from './site'

/**
 * Blog (JM-006). Posts are markdown files in `src/content/blog/<slug>.md` with a small front matter block
 * (title, description, datePublished, dateModified). The markdown subset is deliberately small: `##`/`###`
 * headings (optional `{#id}`), paragraphs, `- ` lists, `[text](href)`, `**bold**`, `_em_` and `\` escapes.
 *
 * Two links are gated by Worker vars (exactly "true" = on, default off):
 * - `/stesen/<slug>` and `/laluan/<code>` links render as plain text unless STATION_PAGES_ENABLED (JM-005).
 * - A paragraph that is only a `/wishlist/...` link renders as an "Import" button, hidden unless WISHLIST_APP_LINKS (JM-008; the same var gates the /wishlist AASA claim and the other import buttons).
 */
export type BlogMeta = {
  slug: string
  title: string
  description: string
  datePublished: string
  dateModified: string
  /** `stations`: the post renders from `<slug>.stations.json` with StationPost (JM-006 design A), not markdown. */
  layout?: 'stations'
}
export type BlogPost = BlogMeta & { body: string }
export type BlogFlags = { stationPages: boolean; wishlist: boolean }
export type BlogEnv = { STATION_PAGES_ENABLED?: string; WISHLIST_APP_LINKS?: string }

export const BLOG_PATH = '/blog'
export const blogPostPath = (slug: string) => `${BLOG_PATH}/${slug}`
export const BLOG_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function blogFlags(env: BlogEnv | null | undefined): BlogFlags {
  return {
    stationPages: env?.STATION_PAGES_ENABLED === 'true',
    wishlist: env?.WISHLIST_APP_LINKS === 'true',
  }
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

/** Parses `---\nkey: value\n---\nbody`. Throws on a missing or malformed field so a bad post fails the build/tests. */
export function parsePost(slug: string, raw: string): BlogPost {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw)
  if (!m) throw new Error(`blog ${slug}: missing front matter`)
  const meta: Record<string, string> = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z]+):\s*(.*)$/.exec(line)
    if (kv) meta[kv[1]] = kv[2].trim()
  }
  const { title, description, datePublished } = meta
  const dateModified = meta.dateModified || datePublished
  if (!BLOG_SLUG.test(slug)) throw new Error(`blog ${slug}: bad slug`)
  if (!title || !description) throw new Error(`blog ${slug}: title and description are required`)
  if (!DATE.test(datePublished ?? '') || !DATE.test(dateModified)) throw new Error(`blog ${slug}: bad date`)
  if (meta.layout && meta.layout !== 'stations') throw new Error(`blog ${slug}: unknown layout`)
  return { slug, title, description, datePublished, dateModified, ...(meta.layout ? { layout: 'stations' as const } : {}), body: m[2] }
}

// ---------- markdown ----------

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; children: Inline[] }
  | { kind: 'em'; children: Inline[] }
  | { kind: 'link'; href: string; children: Inline[] }
export type Block =
  | { kind: 'heading'; level: 2 | 3; id?: string; children: Inline[] }
  | { kind: 'paragraph'; children: Inline[] }
  | { kind: 'list'; items: Inline[][] }
  | { kind: 'button'; href: string; label: string }

const UNESCAPE = /\\([\\[\]*_`(){}#])/g

/** Inline parser: links, **strong**, _em_, backslash escapes. Unknown syntax stays text. */
export function parseInline(src: string): Inline[] {
  const out: Inline[] = []
  let text = ''
  const flush = () => {
    if (text) out.push({ kind: 'text', text }), (text = '')
  }
  let i = 0
  while (i < src.length) {
    const c = src[i]
    if (c === '\\' && i + 1 < src.length) {
      text += src[i + 1]
      i += 2
      continue
    }
    if (c === '[') {
      const close = findClose(src, i + 1, ']')
      if (close > 0 && src[close + 1] === '(') {
        const end = src.indexOf(')', close + 2)
        if (end > 0) {
          flush()
          out.push({ kind: 'link', href: src.slice(close + 2, end).trim(), children: parseInline(src.slice(i + 1, close)) })
          i = end + 1
          continue
        }
      }
    }
    if (c === '*' && src[i + 1] === '*') {
      const end = findClose(src, i + 2, '**')
      if (end > 0) {
        flush()
        out.push({ kind: 'strong', children: parseInline(src.slice(i + 2, end)) })
        i = end + 2
        continue
      }
    }
    if (c === '_' && (i === 0 || /\s/.test(src[i - 1]))) {
      const end = findClose(src, i + 1, '_')
      if (end > i + 1) {
        flush()
        out.push({ kind: 'em', children: parseInline(src.slice(i + 1, end)) })
        i = end + 1
        continue
      }
    }
    text += c
    i++
  }
  flush()
  return out
}

/** Index of the next unescaped `token` from `from`, or -1. */
function findClose(src: string, from: number, token: string) {
  for (let i = from; i < src.length; i++) {
    if (src[i] === '\\') {
      i++
      continue
    }
    if (src.startsWith(token, i)) return i
  }
  return -1
}

export function inlineText(nodes: Inline[]): string {
  return nodes.map((n) => (n.kind === 'text' ? n.text : inlineText(n.children))).join('')
}

const BUTTON = /^\[((?:\\.|[^\]\\])+)\]\((\/wishlist\/[^)\s]+)\)$/

export function parseMarkdown(body: string): Block[] {
  const blocks: Block[] = []
  let para: string[] = []
  let list: string[] | null = null
  const flushPara = () => {
    if (!para.length) return
    const src = para.join(' ')
    para = []
    const b = BUTTON.exec(src)
    if (b) blocks.push({ kind: 'button', href: b[2], label: b[1].replace(UNESCAPE, '$1') })
    else blocks.push({ kind: 'paragraph', children: parseInline(src) })
  }
  const flushList = () => {
    if (list) blocks.push({ kind: 'list', items: list.map(parseInline) }), (list = null)
  }
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) {
      flushPara()
      flushList()
      continue
    }
    const h = /^(#{2,3})\s+(.*?)(?:\s+\{#([a-z0-9-]+)\})?$/.exec(line)
    if (h) {
      flushPara()
      flushList()
      blocks.push({ kind: 'heading', level: h[1].length as 2 | 3, ...(h[3] ? { id: h[3] } : {}), children: parseInline(h[2]) })
      continue
    }
    const li = /^-\s+(.*)$/.exec(line)
    if (li) {
      flushPara()
      ;(list ??= []).push(li[1])
      continue
    }
    if (list) flushList()
    para.push(line)
  }
  flushPara()
  flushList()
  return blocks
}

/** A link that points at a page that may not exist yet (JM-005 station/line pages). */
export const isStationLink = (href: string) => /^\/(stesen|laluan)\//.test(href)

/**
 * Applies the var gates to a parsed body: station/line links become text when station pages are off,
 * and Import buttons are dropped when the wishlist is off. Pure, so the HTML and the tests agree.
 */
export function gateBlocks(blocks: Block[], flags: BlogFlags): Block[] {
  const gate = (nodes: Inline[]): Inline[] =>
    nodes.flatMap((n): Inline[] => {
      if (n.kind === 'text') return [n]
      if (n.kind === 'link' && !flags.stationPages && isStationLink(n.href)) return gate(n.children)
      return [{ ...n, children: gate(n.children) }]
    })
  return blocks.flatMap((b): Block[] => {
    if (b.kind === 'button') return flags.wishlist ? [b] : []
    if (b.kind === 'list') return [{ ...b, items: b.items.map(gate) }]
    return [{ ...b, children: gate(b.children) }]
  })
}

// ---------- SEO ----------

const publisher = {
  '@type': 'Organization',
  '@id': `${SITE.url}/#organization`,
  name: SITE.name,
  url: SITE.url,
  logo: { '@type': 'ImageObject', url: absoluteUrl('/logo.png') },
}

export function blogPostingJsonLd(post: BlogMeta) {
  const url = absoluteUrl(blogPostPath(post.slug))
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: post.title,
    description: post.description,
    inLanguage: 'ms',
    datePublished: post.datePublished,
    dateModified: post.dateModified,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: absoluteUrl(SITE.ogImage),
    author: publisher,
    publisher,
    isPartOf: { '@type': 'Blog', '@id': `${absoluteUrl(BLOG_PATH)}#blog`, name: `Blog ${SITE.name}` },
  }
}

export function blogIndexJsonLd(posts: BlogMeta[]) {
  const url = absoluteUrl(BLOG_PATH)
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    '@id': `${url}#blog`,
    name: `Blog ${SITE.name}`,
    url,
    inLanguage: 'ms',
    publisher,
    blogPost: posts.map((p) => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: absoluteUrl(blogPostPath(p.slug)),
      datePublished: p.datePublished,
      dateModified: p.dateModified,
    })),
  }
}

/** `/sitemaps/blog`: the index page plus every post, lastmod = newest dateModified. */
export function blogSitemapXml(posts: BlogMeta[]) {
  const newest = posts.map((p) => p.dateModified).sort().at(-1)
  const urls = [
    { loc: absoluteUrl(BLOG_PATH), lastmod: newest },
    ...posts.map((p) => ({ loc: absoluteUrl(blogPostPath(p.slug)), lastmod: p.dateModified })),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls
    .map((u) => `<url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('')}</urlset>`
}

/** `2026-12-09` -> `9 Disember 2026`. */
export function formatMalayDate(iso: string) {
  const months = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember']
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${months[m - 1]} ${y}`
}
