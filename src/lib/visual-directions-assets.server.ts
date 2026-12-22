// Server-only: the guide photo bytes, bundled into the Worker as inline data. They are never
// emitted as static assets; only the gated `/visual-directions/*` route reads them.
//
// The photos are PRIVATE BUILD INPUTS, not repository files: they are read from the git-ignored
// `private-media/visual-directions/<folder>/` directory at build time. A clean checkout has none,
// builds and tests normally, and every guide stays on hold (missing media is a release hold and
// is never shown, not even as a placeholder). See docs/jm075-mytown-photos.md.
const PRIVATE_MEDIA = import.meta.glob('/private-media/visual-directions/*/*.webp', {
  eager: true,
  query: '?inline',
  import: 'default',
}) as Record<string, string>

export type AssetMap = Record<string, Record<string, string>>

/** `{ folder: { file: dataUrl } }` from the private build inputs present at build time. */
export function assetMapFrom(globbed: Record<string, string>): AssetMap {
  const out: AssetMap = {}
  for (const [path, data] of Object.entries(globbed)) {
    const m = /\/visual-directions\/([a-z0-9-]+)\/([a-z0-9-]+\.webp)$/.exec(path)
    if (m) (out[m[1]] ??= {})[m[2]] = data
  }
  return out
}

export const BUNDLED_ASSETS: AssetMap = assetMapFrom(PRIVATE_MEDIA)

/** Bytes of a bundled WebP data URL, or null. */
export function webpBytes(dataUrl: string | undefined): Uint8Array<ArrayBuffer> | null {
  const m = dataUrl ? /^data:image\/webp;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl) : null
  if (!m) return null
  const raw = atob(m[1])
  const out = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

/** Pixel size from a WebP header (VP8, VP8L or VP8X), or null when not a WebP. */
export function webpSize(b: Uint8Array): { width: number; height: number } | null {
  const ascii = (s: number, e: number) => String.fromCharCode(...b.subarray(s, e))
  if (b.length < 30 || ascii(0, 4) !== 'RIFF' || ascii(8, 12) !== 'WEBP') return null
  const u16 = (i: number) => b[i] | (b[i + 1] << 8)
  const u24 = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)
  const chunk = ascii(12, 16)
  if (chunk === 'VP8 ') return { width: u16(26) & 0x3fff, height: u16(28) & 0x3fff }
  if (chunk === 'VP8L') {
    const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)
    return { width: (v & 0x3fff) + 1, height: ((v >>> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8X') return { width: u24(24) + 1, height: u24(27) + 1 }
  return null
}

// Synchronous SHA-256 (FIPS 180-4) so the release gate can bind clearances to exact bytes without
// making every gate check async. Results are cached per bundled data URL.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc,
  0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08,
  0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])
export function sha256Hex(data: Uint8Array): string {
  const len = data.length
  const total = Math.ceil((len + 9) / 64) * 64
  const buf = new Uint8Array(total)
  buf.set(data)
  buf[len] = 0x80
  const view = new DataView(buf.buffer)
  view.setUint32(total - 8, Math.floor((len * 8) / 2 ** 32))
  view.setUint32(total - 4, (len * 8) >>> 0)
  const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const w = new Uint32Array(64)
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, hh] = h
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      hh = g
      g = f
      f = e
      e = (d + t1) >>> 0
      d = c
      c = b
      b = a
      a = (t1 + t2) >>> 0
    }
    h[0] += a
    h[1] += b
    h[2] += c
    h[3] += d
    h[4] += e
    h[5] += f
    h[6] += g
    h[7] += hh
  }
  return Array.from(h, (x) => x.toString(16).padStart(8, '0')).join('')
}
const shaCache = new Map<string, string | null>()
/** SHA-256 of a bundled data URL's bytes (cached), or null when it is not a WebP data URL. */
export function assetSha256(dataUrl: string | undefined): string | null {
  if (!dataUrl) return null
  if (!shaCache.has(dataUrl)) {
    const b = webpBytes(dataUrl)
    shaCache.set(dataUrl, b ? sha256Hex(b) : null)
  }
  return shaCache.get(dataUrl)!
}
