import { createServerFn } from '@tanstack/react-start'
import { notFound } from '@tanstack/react-router'
import { getStationData } from './blog-posts'
import { railGuide, RAIL_POST_SLUG } from './rail-guide'
import { stationPagesEnabled } from './stations'
import { getWorkerEnv } from './worker-env'

export const loadRailGuide = createServerFn({ method: 'GET' }).handler(async () => {
  const data = getStationData(RAIL_POST_SLUG)
  if (!data) throw notFound()
  return railGuide(data, stationPagesEnabled(await getWorkerEnv()))
})
