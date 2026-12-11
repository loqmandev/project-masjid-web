import { createServerFn } from '@tanstack/react-start'

/** Server-fn boundary so `cloudflare:workers` never reaches the client bundle. Throws notFound() unless the flag is on. */
export const requireAboutPage = createServerFn({ method: 'GET' }).handler(async () => {
  const { notFound } = await import('@tanstack/react-router')
  const { aboutPageEnabled } = await import('./company')
  const { getWorkerEnv } = await import('./worker-env')
  if (!aboutPageEnabled(await getWorkerEnv())) throw notFound()
  return true
})
