// JM-075 compiled-bundle scan: private guide data must never reach the client build.
//
// Usage (after `vite build`, from the repository root; the script may be invoked through any path,
// symlink or directory with spaces): node scripts/jm075-client-scan.ts [dist] [extra.html ...]
// Prints the scan result as JSON. Exit 0 = clean; 1 = a needle found in dist/client or the extra
// HTML files; 2 = the scan cannot be trusted (wrong cwd, missing build/source/file, no client
// files, or the positive control failed: a needle is missing from dist/server).
//
// Photo bytes are private build inputs in the git-ignored `private-media/visual-directions/`.
// When present they add byte needles (and must then be in the server bundle, so scan the build
// made with the same inputs); when absent (clean checkout) only the text needles apply and the
// result reports `assetFiles: 0`.
//
// Needles are derived from the server-only record source, not hand-copied, so new routes or
// photos are covered automatically. The positive control requires every needle to be present in
// the server bundle; a scan whose needles match nothing proves nothing.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export type Needle = { kind: 'text' | 'asset-sha256' | 'asset-base64'; value: string; label: string }
export type ScanResult = {
  needles: number
  assetFiles: number
  clientFiles: number
  leaks: { needle: string; file: string }[]
  controlMissing: string[]
}

/** Fixed hold/evidence markers that only the server record module produces. */
export const HOLD_MARKERS = [
  'person is still visible',
  'contributor permission not recorded',
  'area clearance pending',
  'dated on-site check missing',
  'photoEvidence',
  'siteChecks',
]

/** Needles from the server record source text and the bundled asset files. */
export function needlesFrom(recordSource: string, assetDir: string): Needle[] {
  const out: Needle[] = []
  const text = (value: string, label: string) => out.push({ kind: 'text', value, label })
  for (const m of recordSource.matchAll(/route\('(?:G|L1|L2|L3)', '(?:lift|escalator)', '([^']+)'\)/g)) text(m[1], 'route landmark')
  for (const m of recordSource.matchAll(/photo\('([a-z0-9-]+\.webp)'/g)) text(m[1], 'photo file')
  for (const m of recordSource.matchAll(/caption: '([^']+)'/g)) text(m[1], 'photo caption')
  for (const h of HOLD_MARKERS) text(h, 'hold marker')
  if (existsSync(assetDir))
    for (const f of readdirSync(assetDir).filter((f) => f.endsWith('.webp'))) {
      const bytes = readFileSync(join(assetDir, f))
      out.push({ kind: 'asset-sha256', value: createHash('sha256').update(bytes).digest('hex'), label: f })
      // A slice from the middle of the file's base64 (not the shared RIFF/WEBP header).
      const b64 = bytes.toString('base64')
      const mid = Math.floor(b64.length / 2 / 4) * 4
      out.push({ kind: 'asset-base64', value: b64.slice(mid, mid + 64), label: f })
    }
  return out
}

function files(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? files(p) : [p]
  })
}

/** Scan `clientDir` (+ extra files) for needles; require each text/base64 needle in `serverDir`. */
export function scan(needles: Needle[], clientDir: string, serverDir: string, extra: string[] = []): ScanResult {
  const client = [...files(clientDir), ...extra]
  const leaks: ScanResult['leaks'] = []
  for (const f of client) {
    const bytes = readFileSync(f)
    const textual = bytes.toString('utf8')
    const sha = createHash('sha256').update(bytes).digest('hex')
    for (const n of needles) {
      const hit = n.kind === 'asset-sha256' ? sha === n.value : textual.includes(n.value)
      if (hit) leaks.push({ needle: `${n.kind}:${n.label}:${n.value.slice(0, 40)}`, file: relative(clientDir, f) || f })
    }
  }
  const server = files(serverDir).map((f) => readFileSync(f, 'utf8')).join('\n')
  const controlMissing = needles
    .filter((n) => n.kind !== 'asset-sha256' && !server.includes(n.value))
    .map((n) => `${n.kind}:${n.label}:${n.value.slice(0, 40)}`)
  const assetFiles = needles.filter((n) => n.kind === 'asset-sha256').length
  return { needles: needles.length, assetFiles, clientFiles: client.length, leaks, controlMissing }
}

/** True when this module is the program entry, however it was invoked (symlinks, spaces, ..). */
export function isEntry(moduleUrl: string, argv1: string | undefined): boolean {
  if (!argv1) return false
  try {
    return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(argv1)
  } catch {
    return false
  }
}

if (isEntry(import.meta.url, process.argv[1])) {
  // Exit 2 for any tool failure (wrong cwd, missing build, unreadable file, empty needle set):
  // only a completed scan that found a needle may exit 1.
  try {
    const [dist = 'dist', ...extra] = process.argv.slice(2)
    const source = 'src/lib/visual-directions.server.ts'
    // Optional private build input; JM075_MEDIA_DIR overrides it (tests use synthetic files).
    const assets = process.env.JM075_MEDIA_DIR || 'private-media/visual-directions/mytown'
    for (const p of [source, join(dist, 'client'), join(dist, 'server'), ...extra])
      if (!existsSync(p)) throw new Error(`missing: ${p} (run from the repository root after a build)`)
    const needles = needlesFrom(readFileSync(source, 'utf8'), assets)
    const r = scan(needles, join(dist, 'client'), join(dist, 'server'), extra)
    console.log(JSON.stringify(r, null, 1))
    const toolFailure = !needles.some((n) => n.kind === 'text') || r.clientFiles === 0 || r.controlMissing.length > 0
    process.exit(toolFailure ? 2 : r.leaks.length ? 1 : 0)
  } catch (e) {
    console.error(`jm075-client-scan: ${e instanceof Error ? e.message : String(e)}`)
    process.exit(2)
  }
}
