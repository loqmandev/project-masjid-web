import { blogPostPath } from './blog'
import { lineAnchor, lineShortName, onColour, type StationPostData } from './station-post'
import { linePath, stationPath } from './stations'

export const RAIL_POST_SLUG = 'masjid-dekat-stesen-lrt-mrt-ktm'
export const RAIL_POST_PATH = blogPostPath(RAIL_POST_SLUG)

/** Keep the station article's place lists on the server. Only station names and their lines are needed for search. */
export function railGuide(data: StationPostData, stationPages: boolean) {
  return {
    stationPages,
    served: data.counts.stations,
    lines: data.lines.map((line) => ({
      code: line.code, colour: line.colour, ink: onColour(line.colour),
      name: lineShortName(line), stops: line.stations.length,
    })),
    stations: Object.entries(data.stations).map(([slug, { name, lines }]) => ({ slug, name, lines })),
  }
}
export type RailGuideData = ReturnType<typeof railGuide>

export function guideLineHref(data: RailGuideData, code: string) {
  return data.stationPages ? linePath(code) : `${RAIL_POST_PATH}#${lineAnchor(code)}`
}

export function guideStationHref(data: RailGuideData, station: RailGuideData['stations'][number]) {
  if (data.stationPages) return stationPath(station.slug)
  return station.lines.length ? guideLineHref(data, station.lines[0]) : RAIL_POST_PATH
}

const compact = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
const prefix = /^(?:(?:stesen|station|lrt|mrt|ktm|laluan)\s+)+/i
const suggestions = ['masjid-jamek', 'pasar-seni', 'kl-sentral']

export function findRailMatches(data: RailGuideData, query: string) {
  const q = compact(query)
  const short = compact(query.trim().replace(prefix, ''))
  const stations = data.stations.map((s) => ({
    name: s.name, detail: s.lines.join(' · '), href: guideStationHref(data, s),
    line: false, key: s.slug,
  }))
  if (!query.trim()) return suggestions.flatMap((key) => stations.filter((s) => s.key === key))
  if (!q || !short) return []
  const lines = data.lines.map((l) => ({
    name: l.name, detail: l.code, href: guideLineHref(data, l.code), line: true, key: l.code,
  }))
  function score(item: typeof stations[number]) {
    const name = compact(item.name)
    if (name === q || (item.line && compact(item.key) === q)) return 0
    if (name === short || name.startsWith(q)) return 1
    if (name.startsWith(short)) return 2
    return name.includes(short) ? 3 : 4
  }
  return [...lines, ...stations]
    .map((item) => ({ item, rank: score(item) }))
    .filter((entry) => entry.rank < 4)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 12)
    .map((entry) => entry.item)
}
