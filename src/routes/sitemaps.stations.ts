import { createFileRoute } from '@tanstack/react-router'
import { stationSitemapResponse } from '@/lib/sitemap'
export const Route = createFileRoute('/sitemaps/stations')({
  server: {
    handlers: {
      GET: () => stationSitemapResponse(),
      HEAD: () => stationSitemapResponse(),
    },
  },
})
