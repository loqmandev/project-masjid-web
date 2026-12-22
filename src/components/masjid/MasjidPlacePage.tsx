import type { ReactNode } from 'react'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import MasjidFacilities from '@/components/MasjidFacilities'
import { Container } from '@/components/ui/Section'
import { googleMapEmbedUrl } from '@/lib/embed-map'
import { galleryPhotos, MOSAIC_MAX } from '@/lib/masjid-gallery'
import { placeParts, titleCaseAddress, venueLabel } from '@/lib/masjid-format'
import type { MasjidReviews } from '@/lib/masjid-reviews'
import type { FacilityCatalogueDetails, PublicMasjidPage } from '@/lib/masjid-types'
import { Gallery, MapHero, NoPhotosCard, UnconfirmedLabel, photoAlt } from './Gallery'
import { Address, AppCard, MapLinks, PlaceCard, StickyBar } from './PlaceCards'
import PrayerTimes from './PrayerTimes'
import Reviews from './Reviews'
import { RoomsBlock } from './RoomsBlock'
import { VenueBreadcrumb } from './VenueBreadcrumb'
import { hubVenue } from '@/lib/venue-rooms'
import type { GuideView } from '@/lib/visual-directions'
import { FloorPicker, GuideAnswer, GuideGallery, PrayerFallback, PreviewBanner } from './VisualDirections'

/**
 * The public masjid page, sketch 108 variant A "Place card". Two columns from lg
 * (main + a sticky 340 px aside), one column below it with a sticky action bar.
 * AJK content arrives through the `about` and `ajk` slots, already flag-gated.
 */
export default function MasjidPlacePage({
  page,
  prayers,
  mapKey,
  reviews,
  facilityCatalogue,
  about,
  ajk,
  stations,
  guide = null,
}: {
  page: PublicMasjidPage
  prayers: Record<string, string> | null
  mapKey: string | null
  reviews: MasjidReviews | null
  facilityCatalogue: FacilityCatalogueDetails[]
  about?: ReactNode
  ajk?: ReactNode
  /** JM-005 "Stesen terdekat" block, already flag-gated. */
  stations?: ReactNode
  /** JM-075 visitor template, only for an allowlisted venue; its loader already dropped raw photos. */
  guide?: GuideView | null
}) {
  const m = page.masjid
  const photos = galleryPhotos(page)
  const place = placeParts(m.districtName, m.stateName)
  const venue = venueLabel(m.type, m.name)
  const address = titleCaseAddress(m.address)
  const hub = hubVenue(page)
  const hasPhotos = photos.length > 0 || !!guide
  // Only a key that yields a valid embed URL for this masjid counts as a map.
  const key = mapKey && googleMapEmbedUrl(mapKey, m.lat, m.lng) ? mapKey : null
  return (
    <>
      <Header />
      <main>
        <Container>
          {hub ? (
            <VenueBreadcrumb venue={hub} name={m.name} />
          ) : (
            <p className="m-0 pt-3.5 text-[0.8rem] text-muted-foreground">
              {venue}
              {place.line ? ` · ${place.line}` : ''}
            </p>
          )}

          {guide ? null : hasPhotos ? (
            <Gallery photos={photos} name={m.name} />
          ) : key ? (
            <MapHero mapKey={key} lat={m.lat} lng={m.lng} name={m.name} />
          ) : (
            <NoPhotosCard />
          )}

          <div className="grid gap-7 pt-[18px] pb-9 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-12 lg:pt-[26px] lg:pb-14">
            <div className="grid min-w-0 gap-7">
              <header>
                <div className="flex flex-wrap gap-1.5">
                  <span className="m-tag">{venue}</span>
                  {place.district && <span className="m-tag">{place.district}</span>}
                </div>
                <h1 className="mt-2 mb-1.5 text-[2rem] leading-[1.1] text-primary text-balance lg:text-[2.7rem]">
                  {m.name}
                </h1>
                {guide?.mode === 'preview' && <PreviewBanner guide={guide} />}
                {guide ? <GuideAnswer guide={guide} /> : <RoomsBlock rooms={page.rooms} venue={page.venue} />}
                <Address address={address} className="mt-2.5" />
                <MapLinks lat={m.lat} lng={m.lng} className="mt-4 flex-wrap lg:hidden" />
              </header>

              {guide && <FloorPicker guide={guide} />}

              {guide && guide.photos.length > 0 && <GuideGallery photos={guide.photos} />}

              {about}

              {prayers ? (
                <PrayerTimes prayers={prayers} />
              ) : guide ? (
                <PrayerFallback zone={guide.esolatZone} zoneName={guide.esolatZoneName} />
              ) : null}

              {stations}

              {Array.isArray(page.facilities) ? (
                <MasjidFacilities
                  photosHidden={!!guide}
                  facilities={page.facilities}
                  catalogue={facilityCatalogue}
                  masjidName={m.name}
                />
              ) : (
                !!page.profile?.facilities.length && (
                  <section>
                    <h2 className="m-h2">Facilities</h2>
                    <ul className="m-ajk m-0">
                      {page.profile.facilities.map((f) => (
                        <li key={f.code}>{f.label}</li>
                      ))}
                    </ul>
                  </section>
                )
              )}

              {reviews && <Reviews reviews={reviews} slug={m.slug} masjidId={m.id} />}

              {photos.length > MOSAIC_MAX && (
                <section id="photos" className="hidden lg:block">
                  <h2 className="m-h2">Photos from visitors</h2>
                  <div className="grid grid-cols-4 gap-2">
                    {photos.map((p, i) => (
                      <figure key={p.url} className="m-shot m-shot-grid">
                        <img
                          src={p.url}
                          alt={photoAlt(m.name, i, p.confirmed, p.facilityLabel)}
                          width={600}
                          height={800}
                          loading="lazy"
                          decoding="async"
                        />
                        {!p.confirmed && <UnconfirmedLabel facilityLabel={p.facilityLabel} />}
                      </figure>
                    ))}
                  </div>
                </section>
              )}

              {ajk}
            </div>

            <aside className="grid min-w-0 gap-3.5 lg:sticky lg:top-28" aria-label="Directions and the app">
              <PlaceCard
                mapKey={hasPhotos ? key : null}
                name={m.name}
                address={address}
                lat={m.lat}
                lng={m.lng}
              />
              <AppCard masjidId={m.id} />
            </aside>
          </div>
        </Container>
        <StickyBar masjidId={m.id} lat={m.lat} lng={m.lng} />
      </main>
      <Footer />
    </>
  )
}

