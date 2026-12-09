/**
 * Minimal QR code encoder for short URLs (the blog's "import on your phone" code, JM-006). Byte mode, error correction
 * level L, versions 1-5 (one Reed-Solomon block each, up to 106 bytes). No dependency; pure, so it renders on the server.
 * Follows ISO/IEC 18004 (and the structure of Project Nayuki's reference encoder).
 */

const DATA_CODEWORDS = [0, 19, 34, 55, 80, 108] // level L, by version
const EC_CODEWORDS = [0, 7, 10, 15, 20, 26]
export const QR_MAX_BYTES = 106

function gfMul(x: number, y: number) {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z & 0xff
}

function rsDivisor(degree: number) {
  const result = new Array<number>(degree).fill(0)
  result[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      result[j] = gfMul(result[j], root)
      if (j + 1 < degree) result[j] ^= result[j + 1]
    }
    root = gfMul(root, 0x02)
  }
  return result
}

function rsRemainder(data: number[], divisor: number[]) {
  const result = new Array<number>(divisor.length).fill(0)
  for (const b of data) {
    const factor = b ^ (result.shift() as number)
    result.push(0)
    divisor.forEach((coef, i) => (result[i] ^= gfMul(coef, factor)))
  }
  return result
}

/** UTF-8 bytes -> data + EC codewords for the smallest version that fits, or null when too long. */
export function encodeCodewords(text: string): { version: number; codewords: number[] } | null {
  const bytes = [...new TextEncoder().encode(text)]
  const version = [1, 2, 3, 4, 5].find((v) => bytes.length + 2 <= DATA_CODEWORDS[v])
  if (!version) return null
  const capacityBits = DATA_CODEWORDS[version] * 8
  const bits: number[] = []
  const push = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1)
  }
  push(0b0100, 4)
  push(bytes.length, 8)
  for (const b of bytes) push(b, 8)
  push(0, Math.min(4, capacityBits - bits.length))
  push(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < capacityBits; pad ^= 0xec ^ 0x11) push(pad, 8)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0))
  return { version, codewords: [...data, ...rsRemainder(data, rsDivisor(EC_CODEWORDS[version]))] }
}

const MASKS: Array<(x: number, y: number) => boolean> = [
  (x, y) => (x + y) % 2 === 0,
  (_x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

/** Module matrix (`[row][col]`, true = dark) for `text`, or null when it does not fit version 5-L. */
export function qrMatrix(text: string, forceMask?: number): boolean[][] | null {
  const enc = encodeCodewords(text)
  if (!enc) return null
  const { version, codewords } = enc
  const size = version * 4 + 17
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const isFn = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const set = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark
    isFn[y][x] = true
  }
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx
        const y = cy + dy
        const d = Math.max(Math.abs(dx), Math.abs(dy))
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4)
      }
  }
  if (version >= 2) {
    const c = version * 4 + 10
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
  }
  const drawFormat = (mask: number) => {
    const data = (1 << 3) | mask // level L = 01
    let rem = data
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const bits = ((data << 10) | rem) ^ 0x5412
    const bit = (i: number) => ((bits >>> i) & 1) !== 0
    for (let i = 0; i <= 5; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  drawFormat(0) // reserves the format areas before the data goes in
  let i = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++)
      for (let j = 0; j < 2; j++) {
        const x = right - j
        const upward = ((right + 1) & 2) === 0
        const y = upward ? size - 1 - vert : vert
        if (!isFn[y][x] && i < codewords.length * 8) {
          modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0
          i++
        }
      }
  }
  const applyMask = (m: number) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!isFn[y][x] && MASKS[m](x, y)) modules[y][x] = !modules[y][x]
  }
  let best = forceMask ?? 0
  if (forceMask === undefined) {
    let bestScore = Infinity
    for (let m = 0; m < 8; m++) {
      applyMask(m)
      drawFormat(m)
      const score = penalty(modules)
      if (score < bestScore) (bestScore = score), (best = m)
      applyMask(m)
    }
  }
  applyMask(best)
  drawFormat(best)
  return modules
}

/** ISO penalty rules N1 (runs), N2 (2x2 blocks), N3 (finder-like 1:1:3:1:1) and N4 (dark balance). */
function penalty(m: boolean[][]) {
  const size = m.length
  let score = 0
  const line = (get: (a: number, b: number) => boolean) => {
    for (let a = 0; a < size; a++) {
      let run = 1
      for (let b = 1; b <= size; b++) {
        if (b < size && get(a, b) === get(a, b - 1)) run++
        else {
          if (run >= 5) score += run - 2
          run = 1
        }
      }
      for (let b = 0; b + 10 < size + 1; b++) {
        const seq = Array.from({ length: 11 }, (_, k) => (b + k < size ? get(a, b + k) : false))
        const p = [true, false, true, true, true, false, true]
        const isP = (off: number) => p.every((v, k) => seq[off + k] === v)
        if ((isP(0) && seq.slice(7, 11).every((v) => !v)) || (isP(4) && seq.slice(0, 4).every((v) => !v))) score += 40
      }
    }
  }
  line((y, x) => m[y][x])
  line((x, y) => m[y][x])
  for (let y = 0; y < size - 1; y++)
    for (let x = 0; x < size - 1; x++) {
      const c = m[y][x]
      if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3
    }
  const dark = m.flat().filter(Boolean).length
  score += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10
  return score
}

/** SVG path data (one unit per module, 4-module quiet zone included in `size`). */
export function qrSvgPath(text: string): { path: string; size: number } | null {
  const m = qrMatrix(text)
  if (!m) return null
  const q = 4
  const parts: string[] = []
  m.forEach((row, y) => row.forEach((dark, x) => dark && parts.push(`M${x + q} ${y + q}h1v1h-1z`)))
  return { path: parts.join(''), size: m.length + q * 2 }
}
