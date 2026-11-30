# SPEC: venue hub signals (room pages point up to their mall hub)

Owner go-ahead 2026-11-30 (SEO audit of 29-30 Nov). Web only. No backend change, no data change, no deploy in this spec.

## 1. Problem

A mall with several prayer rooms has one hub page `/surau/{venue}` and one page per room `/masjid/{slug}`. In Search Console (28 days to 27 Nov 2026) 174 searches show two or more of our pages competing, for example "surau setia city mall": hub 1,168 impressions at position 6.1, room pages 945 at 9.4 and 496 at 4.9.

Measured on production on 2026-11-30:

- Room pages carry a link to their hub only inside `RoomsBlock`, and `RoomsBlock` renders nothing when the place has no `prayer_room` rows. So room pages in hubs created without room rows have **no link to their hub at all**: `surau-nu-sentral-kuala-lumpur`, `surau-nu-sentral-mall-kuala-lumpur`, `surau-berjaya-times-square-kuala-lumpur`, `surau-perempuan-lvl-7-berjaya-times-square-kuala-lumpur`, `surau-mid-valley-megamall-kuala-lumpur`, `surau-one-utama-old-wing-petaling`, `surau-pavilion-kuala-lumpur`. Those hubs are reachable only through the sitemap.
- No room page has breadcrumb structured data.

## 2. Decision (owner, 2026-11-30)

Do **not** point room-page canonicals at the hub. Hubs such as `/surau/trx` (six different buildings), `/surau/ikea-cheras-mytown` and `/surau/klia2` group places that answer different searches. Room pages stay indexable and self-canonical. The hub becomes the clear parent through internal links and breadcrumbs.

Unchanged on purpose:

- `venueSeo` (a hub with exactly one place keeps its canonical on the place page).
- `masjidSeo` title and description rules, including `roomTitle` (a verified floor already goes into the title; an unverified floor never does).
- `RoomsBlock` and its existing "All prayer spaces in X →" link.
- No nearby or sibling lists (anti-scraping decision of 2026-10-29).

## 3. Scope: when the new elements appear

Only on a masjid page whose payload has `page.venue` **and** `page.venue.placeCount > 1`. With no venue, or a one-place venue, the page renders exactly as today (byte-for-byte for the affected regions; the existing tests must keep passing unchanged).

## 4. Changes

### 4.1 Shared label

One exported helper, used by both the hub title and the breadcrumb so they cannot drift:

```ts
// src/lib/venue-rooms.ts
export const venueHubLabel = (name: string) => `Surau di ${name}`
```

`venueSeo` in `src/lib/masjid-seo.ts` builds its title from this helper. Its output must not change (existing `masjid-seo` tests prove it).

### 4.2 Visible breadcrumb on the room page

File: `src/components/masjid/MasjidPlacePage.tsx` (a small component next to `RoomsBlock` is fine).

Today the first line of the page is a muted line `{type label} · {district, state}`:

```tsx
<p className="m-0 pt-3.5 text-[0.8rem] text-muted-foreground">
```

For a page in scope (section 3), render a breadcrumb in that same position and style **instead of** that line (the type and district already appear as tags under the gallery):

```html
<nav aria-label="Breadcrumb" class="…same spacing and text classes…">
  <ol> <!-- inline list, no bullets, separator "›" marked aria-hidden -->
    <li><a href="/">Jejak Masjid</a></li>
    <li><a href="/surau/{venue.slug}">Surau di {venue.name}</a></li>
    <li aria-current="page">{masjid name as shown in the H1}</li>
  </ol>
</nav>
```

- Links: `text-primary`, underline on hover and a visible `focus-visible` state, tap target comfortable on a phone. Follow `BRAND.md` and the tokens in `src/styles.css`; no new colours, no italics.
- Phone widths: the list may wrap to a second line; the current-page item may be hidden below `sm` if needed so the hub link is never pushed off the first line. Whatever is hidden visually must still be in the DOM for assistive tech and crawlers.
- Plain `<a href>` like the rest of the masjid pages. The page must render fully without JavaScript.
- Venue name and masjid name are untrusted strings already validated upstream; render them as text only.

### 4.3 Breadcrumb structured data

New builder in `src/lib/jsonld.ts`:

```ts
export function venueBreadcrumbJsonLd(page: PublicMasjidPage): object | null
```

Returns `null` out of scope (section 3). In scope:

```json
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Jejak Masjid", "item": "https://jejakmasjid.my/" },
    { "@type": "ListItem", "position": 2, "name": "Surau di {venue.name}", "item": "https://jejakmasjid.my/surau/{venue.slug}" },
    { "@type": "ListItem", "position": 3, "name": "{masjid name}" }
  ]
}
```

- URLs from `SITE.url`; item 1 must equal the homepage canonical exactly as `seo({ path: '/' })` writes it (check, do not assume the trailing slash).
- `src/routes/masjid.$slug.tsx`: add it as a second `application/ld+json` script through `jsonLdScript()` only when the builder returns a value. The existing Mosque script is unchanged.
- The visible breadcrumb and the structured data must name the same three items in the same order.

## 5. Tests (vitest, `src/lib/*.test.ts`, existing patterns)

- `jsonld.test.ts`: in scope gives the three items with the right names and URLs, escaped through `jsonLdScript`; `null` with no venue; `null` with `placeCount: 1`.
- `masjid-place-page.test.ts` or `masjid-components.test.ts`: in scope the page has one `nav[aria-label="Breadcrumb"]` with a link to `/surau/{slug}` whose text is `Surau di {name}`, **including when `page.rooms` is empty or missing**; out of scope there is no such nav and the original first line is present.
- `masjid-seo.test.ts`: hub title unchanged after the helper refactor (existing assertions suffice; add one that the title starts with `venueHubLabel(name)`).
- Route head: the masjid route emits two ld+json scripts in scope and one out of scope (follow `masjid-routes.test.ts`).

## 6. Verification before reporting done

1. `pnpm test`: all tests pass. If a test fails that also fails on untouched `origin/develop`, name it and show that it fails there too.
2. `pnpm build` passes.
3. Screenshots for the owner (visible change on public pages): one phone width (390 px) and one desktop width of a room page in scope and one out of scope, saved to `/home/loqman/Documents/project-masjid/.hermes/reviews/venue-hub-signals/`. Use the fixtures in `src/lib/masjid-fixture.ts` or the local dev server, whichever the repo already supports; headless Chromium is at `/usr/bin/chromium`. If this cannot be done without inventing infrastructure, say so instead.
4. `git diff --stat` and `git status --short` in the report.

## 7. Rules for the builder

- Work only in this worktree (`.hermes/worktrees/venue-hub-signals-web`, branch `feature/venue-hub-signals`, cut from `develop`). Never switch branches in the main `project-masjid-web` folder.
- **No commit, no push, no deploy, no `wrangler` command that touches production.** Leave the changes uncommitted; the owner approves commits.
- No new dependencies; do not edit `pnpm-lock.yaml`.
- 14 GB machine: one heavy job at a time; check `MemAvailable` (at least 3 GB free) before `pnpm test` or `pnpm build`.
- Read `CLAUDE.md` and `BRAND.md` in this worktree first.

## 8. Release notes for later (not part of the build)

- Ships as a normal web release: merge into web `develop`, then `main`, deploy by the usual runbook with the owner's go. Rollback is the previous web Worker (never older than `85200cb`).
- After deploy: confirm on production that `/masjid/surau-nu-sentral-kuala-lumpur` links to `/surau/nu-sentral` and carries a BreadcrumbList; re-check Search Console for the mall searches three weeks later.
- Related data work (separate owner approval): venue batch 3 in `.hermes/reviews/venue-prayer-rooms/batch-3/`.
