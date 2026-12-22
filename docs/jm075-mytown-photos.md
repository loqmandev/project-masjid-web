# JM-075 MyTOWN guide photos: private inputs, holds and rollback

The visitor template for `surau-mytown-shopping-centre-kuala-lumpur` uses seven photos. **The
photos are not in this repository.** They are private build inputs: put them in the git-ignored
directory `private-media/visual-directions/mytown/` before `vite build`, and the build inlines them
into the Worker (server bundle only). A checkout without them builds and tests normally; every
missing photo is a release hold and is left out of the page (no placeholder), so the guide stays
off in release.

| # | File | Size | People | Area | Permission |
|---|---|---|---|---|---|
| 1 | 01-entrance-sign.webp | 387×516 | none visible | n/a (entrance) | pending |
| 2 | 02-entrance-door.webp | 284×355 | none visible (door crop) | n/a (entrance) | pending |
| 3 | 03-interior-mats.webp | 480×768 | none visible | pending | pending |
| 4 | 04-interior-partition-wall.webp | 516×470 | none visible | pending | pending |
| 5 | 05-interior-exit-sign.webp | 576×590 | none visible | pending | pending |
| 6 | 06-interior-partitions.webp | 576×530 | none visible | pending | pending |
| 7 | 07-interior-ceiling.webp | 1022×380 | none visible | pending | pending |

Each file is a re-encoded WebP with no EXIF/XMP/ICC metadata. `src/lib/visual-directions.server.ts`
holds a SHA-256 manifest entry per file. The people check, contributor permission and interior
area clearance each name the SHA-256 of the exact bytes they cover, so a different file (even one
of the same size) reopens all its holds. A photo with a still-visible person (blurred or not) is
a permanent hold; only person-free bytes can release.

## Serving

Photos are not static assets. `/visual-directions/<folder>/<file>` (all HTTP methods) answers:

- gate closed, unknown or missing file: 404 `no-store`, empty body;
- local QA preview (build with `VITE_JM075_LOCAL_PREVIEW=1`, loopback host): 200
  `private, no-store`, `noindex`; other methods 405 `Allow: GET, HEAD`;
- release (allowlisted and every hold cleared): 200 `public, max-age=0, must-revalidate` with an
  ETag.

`wrangler.jsonc` allowlists MyTOWN (`VISUAL_DIRECTIONS_VENUES`). That switch alone shows nothing:
the page changes only when every hold is cleared (all seven photos bundled with matching bytes,
people checks, permissions, interior area clearances, and dated on-site G1 evidence for the 8
route landmarks, Blue Zone signage, arrival wall and door, entrance access and opening hours).
Route confirmation is stored as `recordedAt`; the visit date stays `null` until supplied.

## Client bundle scan

After a build, from the repository root: `node scripts/jm075-client-scan.ts dist [rendered.html ...]`.
Text needles (route landmarks, photo files, captions, hold markers) come from the server record;
when `private-media/visual-directions/mytown/` exists its bytes are needles too (scan the build
made with the same inputs; `JM075_MEDIA_DIR` overrides the directory). Exit 0 = clean; 1 = a needle
was found in `dist/client` or the given HTML; 2 = the scan could not be trusted (wrong directory,
missing build or file, no client files, or a needle missing from `dist/server`). The result
reports `assetFiles` (0 in a clean checkout).

## Precedence and rollback limits

- A claimed (AJK) profile description keeps precedence over the guide description. On a guide
  page the AJK cover, every listing, room and facility photo, and each upcoming program's poster
  and sponsor logo are dropped from HTML and hydration data; program titles, dates and sponsor
  names, and the About and AJK sections, stay. Program detail pages are unchanged.
- Rollback = remove the slug from `VISUAL_DIRECTIONS_VENUES`. The next request renders the
  previous page and every guide photo 404s. Pages already cached by browsers or a CDN, search
  snippets and share previews keep the guide content until they refresh; released photos are
  `must-revalidate`. This change does not alter the page cache policy or purge anything.
