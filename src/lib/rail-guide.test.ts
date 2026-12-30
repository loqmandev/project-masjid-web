import { describe, expect, it } from 'vitest'
import { getStationData } from './blog-posts'
import { findRailMatches, guideLineHref, railGuide, RAIL_POST_PATH, RAIL_POST_SLUG } from './rail-guide'

const source = getStationData(RAIL_POST_SLUG)!
const guide = railGuide(source, true)
describe('Klang Valley rail finder', () => {
  it('derives a small index from the published guide without shipping the place lists', () => {
    expect(guide.lines.length).toBe(source.counts.lines)
    expect(guide.stations.length).toBe(source.counts.stationsTotal)
    expect(guide.served).toBe(source.counts.stations)
    expect(JSON.stringify(guide)).not.toContain('places')
  })
  it('uses station paths for station names and lower-case line paths for line codes', () => {
    expect(findRailMatches(guide, 'Stesen LRT Masjid Jamek')[0]?.href).toBe('/stesen/masjid-jamek')
    expect(findRailMatches(guide, 'KJ')[0]?.href).toBe('/laluan/kj')
    expect(findRailMatches(guide, 'LRT Kelana Jaya')[0]?.href).toBe('/laluan/kj')
    expect(findRailMatches(guide, 'pasar-seni')[0]?.href).toBe('/stesen/pasar-seni')
    expect(findRailMatches(guide, 'KL SENTRAL')[0]?.href).toBe('/stesen/kl-sentral')
    expect(findRailMatches(guide, 'No matches')).toEqual([])
    expect(findRailMatches(guide, '?!')).toEqual([])
    expect(findRailMatches(guide, '')).toHaveLength(3)
  })
  it('links to the published article when standalone routes are disabled', () => {
    const fallback = railGuide(source, false)
    expect(guideLineHref(fallback, 'KJ')).toBe(`${RAIL_POST_PATH}#kj`)
    expect(findRailMatches(fallback, 'Masjid Jamek')[0]?.href).toBe(`${RAIL_POST_PATH}#kj`)
  })
})
