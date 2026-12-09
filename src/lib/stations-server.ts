import { createServerFn } from '@tanstack/react-start'
import { lineIslandLoader, stationLoader } from './stations-loaders'

// Server-fn boundary only: the loaders live in stations-loaders.ts so the client bundle never pulls in worker-env.
export const loadStation = createServerFn({ method: 'GET' })
  .inputValidator((data: { slug: string }) => data)
  .handler(({ data }) => stationLoader(data.slug))

export const loadLine = createServerFn({ method: 'GET' })
  .inputValidator((data: { code: string }) => data)
  .handler(({ data }) => lineIslandLoader(data.code))
