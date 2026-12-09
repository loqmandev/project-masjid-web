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

export function lineHead(page: LinePage) {
  return {
    ...withRobots(seo({ title: lineTitle(page.line), description: lineDescription(page), path: linePath(page.line.code) }), page.indexable),
    scripts: [{ type: 'application/ld+json', children: jsonLdScript(lineJsonLd(page)) }],
  }
}
