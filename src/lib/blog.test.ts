import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BlogMarkdown } from '@/components/BlogMarkdown'
import {
  type BlogFlags,
  blogFlags,
  blogIndexJsonLd,
  blogPostingJsonLd,
  blogSitemapXml,
  formatMalayDate,
  gateBlocks,
  parseInline,
  parseMarkdown,
  parsePost,
} from './blog'
import { POSTS, getPost, postMetas } from './blog-posts'
import { htmlLangForPath } from './i18n'
import { jsonLdScript } from './jsonld'
import { sitemapIndex } from './sitemap'

const SLUG = 'masjid-dekat-stesen-lrt-mrt-ktm'
const ON: BlogFlags = { stationPages: true, wishlist: true }
const OFF: BlogFlags = { stationPages: false, wishlist: false }
const html = (body: string, flags: BlogFlags) =>
  renderToStaticMarkup(createElement(BlogMarkdown, { blocks: gateBlocks(parseMarkdown(body), flags) }))

const SAMPLE = `## [LRT Laluan Ampang](/laluan/ag) {#laluan-ag}

[Import laluan ini ke Jejak Masjid](/wishlist/laluan/ag)

### [Stesen Masjid Jamek](/stesen/masjid-jamek)

- **Masjid Jamek Sultan Abdul Samad**: 2 minit berjalan kaki, keluar ikut Pintu B
- **Masjid India**: lebih kurang 6 minit berjalan kaki (anggaran)

[Import ke Jejak Masjid](/wishlist/stesen/masjid-jamek)

Lihat _juga_ [aplikasi](/download) dan \\*bukan tebal\\*.`

describe('front matter', () => {
  it('parses a post', () => {
    const p = parsePost('a-b', '---\ntitle: T\ndescription: D\ndatePublished: 2026-12-09\n---\nBody')
    expect(p).toMatchObject({ slug: 'a-b', title: 'T', description: 'D', datePublished: '2026-12-09', dateModified: '2026-12-09', body: 'Body' })
  })
  it('rejects missing fields, bad dates and bad slugs', () => {
    expect(() => parsePost('a', 'no front matter')).toThrow()
    expect(() => parsePost('a', '---\ntitle: T\ndatePublished: 2026-12-09\n---\n')).toThrow()
    expect(() => parsePost('a', '---\ntitle: T\ndescription: D\ndatePublished: 9 Dec\n---\n')).toThrow()
    expect(() => parsePost('A_B', '---\ntitle: T\ndescription: D\ndatePublished: 2026-12-09\n---\n')).toThrow()
  })
})

describe('markdown', () => {
  it('parses headings with ids, lists, buttons and inline marks', () => {
    const blocks = parseMarkdown(SAMPLE)
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'button', 'heading', 'list', 'button', 'paragraph'])
    expect(blocks[0]).toMatchObject({ kind: 'heading', level: 2, id: 'laluan-ag' })
    expect(blocks[1]).toEqual({ kind: 'button', href: '/wishlist/laluan/ag', label: 'Import laluan ini ke Jejak Masjid' })
    expect(parseInline('a **b** _c_ [d](/e) \\*f\\*')).toEqual([
      { kind: 'text', text: 'a ' },
      { kind: 'strong', children: [{ kind: 'text', text: 'b' }] },
      { kind: 'text', text: ' ' },
      { kind: 'em', children: [{ kind: 'text', text: 'c' }] },
      { kind: 'text', text: ' ' },
      { kind: 'link', href: '/e', children: [{ kind: 'text', text: 'd' }] },
      { kind: 'text', text: ' *f*' },
    ])
  })
  it('renders escaped HTML, never raw', () => {
    const out = html('<script>alert(1)</script> & **<b>**', ON)
    expect(out).toContain('&lt;script&gt;')
    expect(out).not.toContain('<script>')
  })
  it('renders headings, list items and the inline link', () => {
    const out = html(SAMPLE, ON)
    expect(out).toContain('<h2 id="laluan-ag"')
    expect(out).toContain('<li><strong>Masjid Jamek Sultan Abdul Samad</strong>: 2 minit berjalan kaki, keluar ikut Pintu B</li>')
    expect(out).toContain('<em>juga</em>')
    expect(out).toContain('<a href="/download">aplikasi</a>')
    expect(out).toContain('*bukan tebal*')
  })
})

describe('var gates', () => {
  it('reads the vars as exactly "true"', () => {
    expect(blogFlags({ STATION_PAGES_ENABLED: 'true', WISHLIST_APP_LINKS: 'true' })).toEqual(ON)
    expect(blogFlags({ STATION_PAGES_ENABLED: 'TRUE', WISHLIST_APP_LINKS: '1' })).toEqual(OFF)
    expect(blogFlags({})).toEqual(OFF)
    // The backend's WISHLIST_ENABLED is not the web switch: only WISHLIST_APP_LINKS shows the buttons.
    expect(blogFlags({ WISHLIST_ENABLED: 'true' } as never).wishlist).toBe(false)
    expect(blogFlags(undefined)).toEqual(OFF)
  })
  it('links stations and lines, and shows Import buttons, when both are on', () => {
    const out = html(SAMPLE, ON)
    expect(out).toContain('<a href="/stesen/masjid-jamek">Stesen Masjid Jamek</a>')
    expect(out).toContain('<a href="/laluan/ag">LRT Laluan Ampang</a>')
    expect(out).toContain('href="/wishlist/stesen/masjid-jamek"')
    expect(out).toContain('href="/wishlist/laluan/ag"')
  })
  it('renders station and line names as plain text when station pages are off', () => {
    const out = html(SAMPLE, { stationPages: false, wishlist: true })
    expect(out).not.toContain('href="/stesen/')
    expect(out).not.toContain('href="/laluan/')
    expect(out).toContain('>Stesen Masjid Jamek</h3>')
    expect(out).toContain('href="/wishlist/stesen/masjid-jamek"')
  })
  it('hides Import buttons when the wishlist is off', () => {
    const out = html(SAMPLE, { stationPages: true, wishlist: false })
    expect(out).not.toContain('/wishlist/')
    expect(out).not.toContain('Import')
    expect(out).toContain('href="/stesen/masjid-jamek"')
  })
})

describe('SEO', () => {
  const meta = { slug: SLUG, title: 'T', description: 'D', datePublished: '2026-12-09', dateModified: '2026-12-10' }
  it('builds BlogPosting JSON-LD', () => {
    const ld = blogPostingJsonLd(meta)
    expect(ld).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: 'T',
      description: 'D',
      inLanguage: 'ms',
      datePublished: '2026-12-09',
      dateModified: '2026-12-10',
      url: `https://jejakmasjid.my/blog/${SLUG}`,
      mainEntityOfPage: { '@type': 'WebPage', '@id': `https://jejakmasjid.my/blog/${SLUG}` },
      publisher: { '@type': 'Organization', name: 'Jejak Masjid' },
    })
    expect(jsonLdScript(ld)).not.toContain('<')
  })
  it('builds the Blog index JSON-LD', () => {
    expect(blogIndexJsonLd([meta]).blogPost).toEqual([
      { '@type': 'BlogPosting', headline: 'T', url: `https://jejakmasjid.my/blog/${SLUG}`, datePublished: '2026-12-09', dateModified: '2026-12-10' },
    ])
  })
  it('lists /blog and every post in /sitemaps/blog, and the index links it', () => {
    const xml = blogSitemapXml([meta])
    expect(xml).toContain('<url><loc>https://jejakmasjid.my/blog</loc><lastmod>2026-12-10</lastmod></url>')
    expect(xml).toContain(`<url><loc>https://jejakmasjid.my/blog/${SLUG}</loc><lastmod>2026-12-10</lastmod></url>`)
    expect(sitemapIndex()).toContain('<sitemap><loc>https://jejakmasjid.my/sitemaps/blog</loc></sitemap>')
    expect(sitemapIndex(10, 5000, true)).toContain('/sitemaps/blog')
  })
  it('serves the blog in Malay', () => {
    expect(htmlLangForPath('/blog')).toBe('ms')
    expect(htmlLangForPath(`/blog/${SLUG}/`)).toBe('ms')
    expect(htmlLangForPath('/bloggers')).toBe('en-MY')
  })
  it('formats dates in Malay', () => {
    expect(formatMalayDate('2026-12-09')).toBe('9 Disember 2026')
  })
})

describe('the station post (generated by scripts/blog/build-station-post.mjs)', () => {
  const post = getPost(SLUG)!
  it('is bundled with its front matter', () => {
    expect(post.title).toBe('Senarai masjid dekat stesen LRT, MRT & KTM')
    expect(POSTS.map((p) => p.slug)).toContain(SLUG)
    expect(postMetas().every((m) => !('body' in m))).toBe(true)
  })
  it('is masjid only, in the brand voice', () => {
    const list = post.body.split('\n').filter((l) => l.startsWith('- **'))
    expect(list.length).toBeGreaterThan(50)
    expect(list.some((l) => /surau|prayer room|majestic hotel|petronas/i.test(l))).toBe(false)
    expect(post.body).not.toMatch(/\bkami\b/i)
    expect(post.body).not.toMatch(/!/)
  })
  it('labels non-high-confidence walks as anggaran, and names the KD terminus Pelabuhan Klang', () => {
    for (const l of post.body.split('\n').filter((x) => x.includes('lebih kurang'))) expect(l).toContain('(anggaran)')
    // The KD terminus has no masjid within 15 min in the 9 Dec data; if it appears, it is named Pelabuhan Klang.
    if (post.body.includes('/stesen/pelabuhan-klang-selatan'))
      expect(post.body).toContain('[Stesen Pelabuhan Klang](/stesen/pelabuhan-klang-selatan)')
    expect(post.body).not.toMatch(/Pelabuhan Klang Selatan|Pel Klang Sel/i)
  })
  it('gives every station a station link and an Import button', () => {
    const stations = post.body.match(/^### .*$/gm) ?? []
    const buttons = post.body.match(/^\[Import ke Jejak Masjid\]\(\/wishlist\/stesen\/[a-z0-9-]+\)$/gm) ?? []
    expect(stations.length).toBeGreaterThan(50)
    expect(stations.every((s) => /^### \[Stesen [^\]]+\]\(\/stesen\/[a-z0-9-]+\)$/.test(s))).toBe(true)
    expect(buttons.length).toBe(stations.length)
  })
  it('renders with both vars off without any gated link', () => {
    const out = renderToStaticMarkup(
      createElement(BlogMarkdown, { blocks: gateBlocks(parseMarkdown(post.body), OFF) }),
    )
    expect(out).not.toMatch(/href="\/(stesen|laluan|wishlist)\//)
    expect(out).toContain('href="#laluan-kj"')
  })
})
