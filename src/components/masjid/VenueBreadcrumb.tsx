import { venueHubLabel } from '@/lib/venue-rooms'
import type { VenueSummary } from '@/lib/masjid-types'

const link =
  'min-w-0 py-2 [overflow-wrap:anywhere] text-primary hover:underline underline-offset-[3px] focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-sm'

/**
 * Jejak Masjid > Surau di {venue} > {this place}. Replaces the muted type/district line
 * on room pages inside a multi-place hub. Below `sm` the current-page item is visually
 * hidden (sr-only, still in the DOM) so the hub link stays on the first line.
 */
export function VenueBreadcrumb({ venue, name }: { venue: Pick<VenueSummary, 'slug' | 'name'>; name: string }) {
  return (
    <nav aria-label="Breadcrumb" className="m-0 pt-1.5 text-[0.8rem] text-muted-foreground">
      <ol className="m-0 flex list-none flex-wrap items-center p-0">
        <li className="m-0 p-0">
          <a className={link} href="/">
            Jejak Masjid
          </a>
        </li>
        <li className="m-0 flex min-w-0 items-baseline p-0">
          <span aria-hidden="true" className="flex-none px-1.5">
            ›
          </span>
          <a className={link} href={`/surau/${venue.slug}`}>
            {venueHubLabel(venue.name)}
          </a>
        </li>
        <li aria-current="page" className="m-0 flex min-w-0 items-baseline p-0 max-sm:sr-only">
          <span aria-hidden="true" className="flex-none px-1.5 max-sm:hidden">
            ›
          </span>
          <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
        </li>
      </ol>
    </nav>
  )
}
