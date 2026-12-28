import { createServerFn } from '@tanstack/react-start'

/** Load in one round trip. No credentials or payer information enter cached HTML. */
export const loadHomepage = createServerFn({ method: 'GET' }).handler(async () => {
  const { getWorkerEnv } = await import('./worker-env')
  const { getPublicStats } = await import('./public-stats-api.server')
  const { getRequest } = await import('@tanstack/react-start/server')
  const { supportEnabled } = await import('./support-chip.server')
  const env = await getWorkerEnv()
  return { stats: await getPublicStats(env), chipEnabled: supportEnabled(env, new URL(getRequest().url)) }
})
