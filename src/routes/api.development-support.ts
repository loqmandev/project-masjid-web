import { createFileRoute } from '@tanstack/react-router'

const methodNotAllowed = () => new Response(null, {
  status: 405, headers: { Allow: 'POST', 'Cache-Control': 'private, no-store' },
})

export const Route = createFileRoute('/api/development-support')({
  server: { handlers: {
    GET: methodNotAllowed,
    HEAD: methodNotAllowed,
    POST: async ({ request }) => {
      const { getWorkerEnv } = await import('@/lib/worker-env')
      const { supportPurchase } = await import('@/lib/support-chip.server')
      return supportPurchase(request, await getWorkerEnv())
    },
  } },
})
