import { describe, expect, it, vi } from 'vitest'
import { amountInSen, formatRinggit, supportPresets } from './support-amount'
import { chipConfigured, supportEnabled, supportPurchase } from './support-chip.server'

const origin = 'https://jejakmasjid.my'
const id = '11111111-2222-3333-4444-555555555555'
const brand = '77777777-8888-9999-aaaa-bbbbbbbbbbbb'
const checkout = `https://gate.chip-in.asia/p/${id}/`
const input = { amount: '5', email: 'reader+test@example.org', locale: 'ms' }
const config = () => ({
  SUPPORT_CHIP_SECRET: 'fake-unit-test-key', SUPPORT_CHIP_BRAND_ID: brand, SUPPORT_CHIP_MODE: 'live',
  SUPPORT_CHIP_LIMITER: { limit: vi.fn(async () => ({ success: true })) },
})
function post(data: unknown = input, headers: Record<string, string> = {}, host = origin) {
  return new Request(host + '/api/development-support', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: host, 'CF-Connecting-IP': '192.0.2.1', ...headers },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  })
}
const gateway = (total = 500, patch: Record<string, unknown> = {}) => vi.fn(async (_url: string, _init: RequestInit) =>
  Response.json({ id, status: 'created', brand_id: brand, is_test: false, checkout_url: checkout,
    purchase: { currency: 'MYR', total }, ...patch }, { status: 201 }))

describe('one-time CHIP contributions', () => {
  it('keeps the five presets in owner order', () => expect(supportPresets).toEqual(['5', '10', '20', '50', '100']))
  it.each([['5',500],['10',1000],['20',2000],['50',5000],['100',10000],['5.00',500],['05.01',501],['5.1',510],['5,35',535],['12.34',1234],['200.40',20040],['999.99',99999],['1000',100000],['1000.00',100000],['1,000',100000],['1,000.00',100000]] as const)(
    '%s uses exact integer sen at both boundaries', async (amount, sen) => {
      expect(amountInSen(amount)).toBe(sen)
      expect(amountInSen(formatRinggit(sen).slice(2))).toBe(sen)
      const send = gateway(sen)
      const response = await supportPurchase(post({ ...input, amount }), config(), send)
      expect(response.status).toBe(200)
      expect(response.headers.get('Cache-Control')).toContain('no-store')
      expect(await response.json()).toEqual({ checkout })
      expect(send).toHaveBeenCalledTimes(1)
      const [url, init] = send.mock.calls[0]
      expect(url).toBe('https://gate.chip-in.asia/api/v1/purchases/')
      // The Workers runtime rejects 'error' at this compatibility date before sending anything.
      expect(init).toMatchObject({ method: 'POST', redirect: 'manual' })
      expect(new Headers(init.headers).get('Authorization')).toBe('Bearer fake-unit-test-key')
      const data = JSON.parse(String(init.body))
      expect(data.purchase.products).toEqual([{ name: 'Jejak Masjid development support', price: sen }])
      expect(data.brand_id).toBe(brand)
      expect(data.purchase.currency).toBe('MYR')
      expect(data.client).toEqual({ email: input.email })
      expect(data.force_recurring).toBe(false)
      expect(data.send_receipt).toBe(true)
      expect(data.cancel_redirect).toBe(origin + '/sokong')
    })
  it.each(['', '0', '1','4.99','4,99','4.999','5.001','5.', ' 5', '+5','-5','5e1','0,500','0,999','0,010','000,005','000,500','01,000','0,500.00','1,00','1,0000','1,000,00','1,000.01','10,00,00','5,000','9'.repeat(400),'Infinity','NaN','1000.01','1000,01','1001','5000','999999999999999999999',5,null,{},true])(
    'rejects invalid, below-minimum or above-maximum %j before CHIP', async amount => {
      const send = gateway()
      expect(amountInSen(amount)).toBeNull()
      expect((await supportPurchase(post({ ...input, amount }), config(), send)).status).toBe(400)
      expect(send).not.toHaveBeenCalled()
    })
  it('offers live checkout whatever host asked first, because the homepage HTML is cached for everyone', () => {
    const env = config()
    const test = { ...env, SUPPORT_CHIP_MODE: 'test' }
    expect(supportEnabled(env, new URL(origin))).toBe(true)
    expect(supportEnabled(env, new URL('https://www.jejakmasjid.my/en'))).toBe(true)
    for (const host of ['https://jejakmasjid.my:8443/', 'https://jejakmasjid.my:2053/en', 'https://jejakmasjid.my./']) {
      expect(supportEnabled(env, new URL(host))).toBe(true)
    }
    expect(supportEnabled(test, new URL(origin))).toBe(false)
    expect(supportEnabled(test, new URL('http://127.0.0.1:8792/'))).toBe(true)
    expect(supportEnabled({}, new URL(origin))).toBe(false)
  })
  it('requires a usable server-only configuration and fails closed', async () => {
    const send=gateway()
    for (const missing of Object.keys(config())) {
      const partial = { ...config(), [missing]: undefined }
      expect(chipConfigured(partial)).toBe(false)
      expect((await supportPurchase(post(), partial, send)).status).toBe(503)
    }
    expect(chipConfigured({ ...config(), SUPPORT_CHIP_MODE: 'yes' })).toBe(false)
    expect(chipConfigured({ ...config(), SUPPORT_CHIP_BRAND_ID: 'not-a-brand' })).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })
  it('prevents cross-origin creation, invalid input, arbitrary redirects and rate-limit bypass', async () => {
    const env=config(), send=gateway()
    for (const request of [post(input, { Origin: '' }), post(input, { Origin: 'https://other.example' }), post(input, {}, 'https://other.example'),
      post(input, { 'Content-Type': 'text/plain' }), post(input, { 'CF-Connecting-IP': '' }), post({ ...input, locale:'xx' }),
      post({ ...input, email: 'not-email' }), post({ ...input, email: 'a@example.org\ncc:test' }), post({ ...input, price: 1 }),
      post({ ...input, success_redirect: 'https://other.example' }), post('{'),post('x'.repeat(2500)),post(null),post([]),
      new Request(origin+'/api/development-support')]) {
      const r=await supportPurchase(request,env,send)
      expect(r.status).toBeGreaterThanOrEqual(400)
      expect(r.headers.get('Cache-Control')).toContain('no-store')
    }
    env.SUPPORT_CHIP_LIMITER.limit.mockResolvedValueOnce({ success:false })
    expect((await supportPurchase(post(),env,send)).status).toBe(429)
    env.SUPPORT_CHIP_LIMITER.limit.mockRejectedValueOnce(new Error('service down'))
    expect((await supportPurchase(post(),env,send)).status).toBe(503)
    expect(send).not.toHaveBeenCalled()
  })
  it('accepts a matching test purchase only on loopback and keeps the English return path', async () => {
    const env={ ...config(), SUPPORT_CHIP_MODE:'test' }
    const send=gateway(500,{is_test:true})
    expect((await supportPurchase(post(),env,send)).status).toBe(403)
    expect((await supportPurchase(post({...input, locale:'en'}, {}, 'http://127.0.0.1:4173'),env,send)).status).toBe(200)
    expect(JSON.parse(String(send.mock.calls[0][1].body)).cancel_redirect).toBe(origin+'/en/support-us')
  })
  it('accepts the documented link and the /details/ link that live CHIP really returns', async () => {
    for (const url of [checkout, checkout + 'details/']) {
      const r = await supportPurchase(post(), config(), gateway(500, { checkout_url: url }))
      expect(r.status).toBe(200)
      expect(await r.json()).toEqual({ checkout: url })
    }
  })
  it('does not expose wrong currency, totals, brands, URLs, secrets or a fake success', async () => {
    for (const patch of [{checkout_url:checkout.replace('asia/','asia.example/')},{checkout_url:checkout+'?bad=1'},
      ...['details/?next=https://other.example','details/#x','../../other/','//other.example/','details','%2e%2e/','details/\n'].map(end => ({ checkout_url: checkout + end })),
      {checkout_url:checkout.replace('https://','https://user@')+'details/'}, {checkout_url:checkout.replace('asia/','asia:8443/')+'details/'}, {checkout_url:checkout.replace('https:','http:')+'details/'},
      {checkout_url:'https://other.example'}, {id:brand}, {brand_id:id}, {status:'paid'}, {is_test:true},
      {purchase:{currency:'USD',total:500}}, {purchase:{currency:'MYR',total:499}}, {purchase:null}]) {
      const r=await supportPurchase(post(),config(),gateway(500,patch))
      expect(r.status).toBe(502)
      expect(await r.text()).not.toMatch(/example|fake-unit-test-key|https:/)
    }
    for(const send of [async()=>new Response('private gateway error',{status:401}),async()=>new Response('not json'),async()=>{throw Error('private gateway exception')}]) {
      const r=await supportPurchase(post(),config(),send)
      expect(r.status).toBe(502);expect(await r.text()).not.toContain('private')
    }
  })
})
