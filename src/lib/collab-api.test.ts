import { describe, expect, it, vi } from 'vitest'
import { fetchCollabPage, sendCollabRefOpen } from './collab-api'

vi.mock('@tanstack/react-start/server', () => ({ getRequestHeader: () => '198.51.100.9', setResponseHeader: () => {} }))
vi.mock('./worker-env', () => ({ getWorkerEnv: vi.fn() }))

const INTRO = {
  id: 'c1',
  slug: 'pts-2027',
  title: 'Jelajah Setem Masjid 2027',
  tagline: 'Collect stamps at masjids.',
  partner: { name: 'PTS', label: 'With PTS', logoUrl: 'https://media.example/logo.png' },
  country: 'MY',
  startsAt: '2027-01-01T00:00:00.000Z',
  endsAt: '2027-03-31T15:59:59.000Z',
  stampGoal: 10,
  heroImageUrl: null,
  bannerImageUrl: 'https://media.example/banner.jpg',
  consentText: 'consent',
  consentVersion: 3,
  privacyUrl: 'https://example.org/privacy',
  registrationFields: [],
}

describe('backend calls', () => {
  const env = (respond: (r: Request) => Response) => {
    const calls: Request[] = []
    return { calls, env: { JM_API_BASE: 'https://api.test', JM_API: { fetch: async (r: Request) => (calls.push(r), respond(r)) } } }
  }
  it('published Collab: intro read with the visitor IP on the gateway', async () => {
    const { calls, env: e } = env(() => Response.json(INTRO))
    const result = await fetchCollabPage('pts-2027', e)
    expect(result).toMatchObject({ status: 'ok', collab: { title: INTRO.title } })
    expect(calls[0].url).toBe('https://api.test/api/collabs/pts-2027/intro')
    expect(calls[0].headers.get('X-JM-Client-IP')).toBe('198.51.100.9')
  })
  it('unknown Collab or flag off (404) is not_found; other failures are unavailable; bad slug makes no call', async () => {
    expect(await fetchCollabPage('nope', env(() => Response.json({ error: 'Not found' }, { status: 404 })).env)).toEqual({ status: 'not_found' })
    expect(await fetchCollabPage('pts-2027', env(() => new Response('x', { status: 503 })).env)).toEqual({ status: 'unavailable' })
    expect(await fetchCollabPage('pts-2027', env(() => Response.json({ slug: 'pts-2027' })).env)).toEqual({ status: 'unavailable' })
    const bad = env(() => Response.json(INTRO))
    expect(await fetchCollabPage('../admin', bad.env)).toEqual({ status: 'not_found' })
    expect(bad.calls).toHaveLength(0)
  })
  it('ref-open forwards { ref, surface: web } and never throws', async () => {
    const { calls, env: e } = env(() => new Response(null, { status: 204 }))
    await sendCollabRefOpen('pts-2027', 'abcd2345', e)
    expect(calls[0].method).toBe('POST')
    expect(calls[0].url).toBe('https://api.test/api/collabs/pts-2027/ref-open')
    expect(await calls[0].json()).toEqual({ ref: 'abcd2345', surface: 'web' })
    await sendCollabRefOpen('pts-2027', 'bad', e)
    await sendCollabRefOpen('Bad Slug', 'abcd2345', e)
    expect(calls).toHaveLength(1)
    await expect(sendCollabRefOpen('pts-2027', 'abcd2345', { JM_API: { fetch: () => Promise.reject(new Error('down')) } })).resolves.toBeUndefined()
  })
})

