import { seo } from './seo'
import { jsonLdScript } from './jsonld'
import {
  type LinePage,
  type StationPage,
  lineDescription,
  lineJsonLd,
  linePath,
  lineTitle,
  stationDescription,
  stationJsonLd,
  stationPath,
  stationTitle,
} from './stations'

/**
 * Head for /stesen and /laluan. A page the backend marks not indexable (a station with no masjid in 15 min, a line
 * with fewer than 3 such stations) is `noindex, follow`: it stays out of search but its masjid links still count.
 */
function withRobots(head: ReturnType<typeof seo>, indexable: boolean) {
  if (indexable) return head
  return {
    ...head,
    meta: head.meta.map((m) => (m.name === 'robots' ? { name: 'robots', content: 'noindex, follow' } : m)),
  }
}

export function stationHead(page: StationPage) {
  return {
    ...withRobots(
      seo({ title: stationTitle(page.station), description: stationDescription(page), path: stationPath(page.station.slug) }),
      page.indexable,
    ),
    scripts: [{ type: 'application/ld+json', children: jsonLdScript(stationJsonLd(page)) }],
  }
}

/** What the /laluan head needs, small enough for the loader data (the page itself is a static island). */
export type LineHeadMeta = { title: string; description: string; path: string; indexable: boolean }
export const lineHeadMeta = (page: LinePage): LineHeadMeta => ({
  title: lineTitle(page.line),
  description: lineDescription(page),
  path: linePath(page.line.code),
  indexable: page.indexable,
})
/** Head tags without JSON-LD: on /laluan the JSON-LD is inside the island (lib/line-page-html.ts). */
export function lineHeadTags(m: LineHeadMeta) {
  return withRobots(seo({ title: m.title, description: m.description, path: m.path }), m.indexable)
}

export function lineHead(page: LinePage) {
  return {
    ...lineHeadTags(lineHeadMeta(page)),
    scripts: [{ type: 'application/ld+json', children: jsonLdScript(lineJsonLd(page)) }],
  }
}
