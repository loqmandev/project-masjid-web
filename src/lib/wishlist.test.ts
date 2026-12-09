import { describe, expect, it, vi } from 'vitest'
import {
  androidImportIntentUrl,
  appImportUrl,
  formatShareCode,
  normalizeLineCode,
  normalizeShareCode,
  placeArea,
  validStationSlug,
  validateLineTemplate,
  validateSharedWishlist,
  validateStationTemplate,
} from './wishlist'
import { htmlLangForPath } from './i18n'

vi.mock('@tanstack/react-start/server', () => ({ getRequestHeader: () => '198.51.100.9', setResponseHeader: () => {} }))

describe('share codes and refs', () => {
  it('normalises a typed or pasted code; rejects anything else', () => {
    expect(normalizeShareCode(' abcde-12345 ')).toBe('ABCDE12345')
    expect(normalizeShareCode('ab cde 12345')).toBe('ABCDE12345')
    for (const bad of ['ABCDE1234I', 'ABCDE1234', 'ABCDE123456', '', null, undefined, '../../api']) expect(normalizeShareCode(bad)).toBeNull()
    expect(formatShareCode('ABCDE12345')).toBe('ABCDE 12345')
  })
  it('station slugs and line codes', () => {
    expect(validStationSlug('masjid-jamek')).toBe(true)
    for (const bad of ['-a', 'a-', 'a--b', 'A', 'a/b', 'x']) expect(validStationSlug(bad)).toBe(false)
    expect(normalizeLineCode('kj')).toBe('KJ')
    expect(normalizeLineCode('K1')).toBeNull()
  })
  it('custom-scheme and Android intent links carry source and ref', () => {
    expect(appImportUrl('share', 'ABCDE12345')).toBe('jejakmasjidmobile://wishlist/import?source=share&ref=ABCDE12345')
    expect(appImportUrl('station', 'masjid-jamek')).toBe('jejakmasjidmobile://wishlist/import?source=station&ref=masjid-jamek')
    const intent = androidImportIntentUrl('line', 'KJ')
    expect(intent).toMatch(/^intent:\/\/wishlist\/import\?source=line&ref=KJ#Intent;scheme=jejakmasjidmobile;package=my\.lonasoft\.jejakmasjidmobile;/)
    expect(intent).toContain('S.browser_fallback_url=https%3A%2F%2Fplay.google.com')
  })
  it('wishlist pages are Malay', () => {
    expect(htmlLangForPath('/wishlist/ABCDE12345')).toBe('ms')
    expect(htmlLangForPath('/wishlist/stesen/masjid-jamek')).toBe('ms')
  })
})

describe('payload validation', () => {
  const place = { slug: 'masjid-india-kuala-lumpur-1403003', name: 'Masjid India', type: 'masjid', districtName: 'Kuala Lumpur', stateName: 'Kuala Lumpur', lat: 3.1, lng: 101.6 }
  it('shared list: name + masjids; drops bad entries; refuses a bad envelope', () => {
    expect(validateSharedWishlist({ name: 'Ramadan 2027', masjids: [place, { name: '' }, 7], count: 3 })).toEqual({
      name: 'Ramadan 2027',
      masjids: [{ slug: place.slug, name: 'Masjid India', type: 'masjid', districtName: 'Kuala Lumpur', stateName: 'Kuala Lumpur' }],
    })
    expect(validateSharedWishlist({ name: 'x'.repeat(61), masjids: [] })).toBeNull()
    expect(validateSharedWishlist({ masjids: [] })).toBeNull()
    expect(validateSharedWishlist(null)).toBeNull()
  })
  it('station template keeps walk time and the estimate flag', () => {
    const t = validateStationTemplate({
      kind: 'station', name: 'Masjid & Surau dekat Stesen Masjid Jamek', station: { slug: 'masjid-jamek', name: 'Masjid Jamek', lines: [] },
      places: [{ ...place, walkMin: 3, confidence: 'check' }, { ...place, walkMin: 'x' }], count: 2, dropped: 0,
    })
    expect(t?.places).toEqual([expect.objectContaining({ name: 'Masjid India', walkMin: 3, confidence: 'check' })])
    expect(validateStationTemplate({ kind: 'station', name: 'x', station: { slug: 'a', name: 'A' }, places: [] })).toBeNull()
    expect(validateStationTemplate({ kind: 'line' })).toBeNull()
  })
  it('line template: stations in order, empty stations dropped, count recomputed', () => {
    const t = validateLineTemplate({
      kind: 'line', name: 'Masjid & Surau sepanjang LRT Kelana Jaya', line: { code: 'KJ', name: 'LRT Kelana Jaya Line', colour: '#E0115F' },
      stations: [
        { slug: 'pasar-seni', name: 'Pasar Seni', seq: 14, places: [{ ...place, walkMin: 5, confidence: 'high' }] },
        { slug: 'kl-sentral', name: 'KL Sentral', seq: 15, places: [] },
      ],
      count: 99, dropped: 4,
    })
    expect(t).toMatchObject({ line: { code: 'KJ', colour: '#E0115F' }, count: 1, dropped: 4 })
    expect(t?.stations.map((s) => s.slug)).toEqual(['pasar-seni'])
  })
  it('area label', () => {
    expect(placeArea({ districtName: 'Kuala Lumpur', stateName: 'Kuala Lumpur' })).toBe('Kuala Lumpur')
    expect(placeArea({ districtName: 'Petaling', stateName: 'Selangor' })).toBe('Petaling, Selangor')
    expect(placeArea({ districtName: null, stateName: null })).toBe('')
  })
})

describe('wishlistApiGet', () => {
  it('reads through the service binding, forwards the visitor IP as X-JM-Client-IP, never caches, maps non-200 to a status', async () => {
    const { wishlistApiGet } = await import('./wishlist-api')
    const seen: Request[] = []
    const env = {
      JM_API: {
        fetch: async (r: Request) => {
          seen.push(r)
          return r.url.endsWith('/share/ABCDE12345') ? Response.json({ name: 'L', masjids: [] }) : new Response('{}', { status: 404 })
        },
      },
    }
    expect(await wishlistApiGet('/api/public/wishlists/share/ABCDE12345', env)).toEqual({ status: 200, body: { name: 'L', masjids: [] } })
    expect(await wishlistApiGet('/api/public/wishlists/share/ZZZZZ12345', env)).toEqual({ status: 404, body: null })
    expect(seen[0].url).toBe('https://apiv2.jejakmasjid.my/api/public/wishlists/share/ABCDE12345')
    expect(seen[0].headers.get('x-jm-client-ip')).toBe('198.51.100.9')
    expect(seen[0].headers.get('x-forwarded-for')).toBeNull()
    // Over the public URL (no binding) no client IP is sent: the backend would not trust it there.
    const pub: Request[] = []
    const realFetch = globalThis.fetch
    globalThis.fetch = (async (r: Request) => { pub.push(r); return new Response('{}', { status: 404 }) }) as typeof fetch
    try {
      expect(await wishlistApiGet('/api/public/wishlists/share/ABCDE12345', {})).toEqual({ status: 404, body: null })
    } finally {
      globalThis.fetch = realFetch
    }
    expect(pub[0].headers.get('x-jm-client-ip')).toBeNull()
    expect(pub[0].headers.get('x-forwarded-for')).toBeNull()
    const broken = { JM_API: { fetch: async () => { throw new Error('down') } } }
    expect(await wishlistApiGet('/api/public/wishlists/share/ABCDE12345', broken)).toEqual({ status: 503, body: null })
  })
})
