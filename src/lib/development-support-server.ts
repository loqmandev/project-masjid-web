import { createServerFn } from '@tanstack/react-start'

/** Only a yes/no reaches the page. No credentials or payer information enter the HTML. */
export const loadSupport = createServerFn({ method: 'GET' }).handler(async () => {
  const { getWorkerEnv } = await import('./worker-env')
  const { getRequest } = await import('@tanstack/react-start/server')
  const { supportEnabled } = await import('./support-chip.server')
  return { chipEnabled: supportEnabled(await getWorkerEnv(), new URL(getRequest().url)) }
})
