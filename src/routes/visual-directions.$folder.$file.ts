import { createFileRoute } from '@tanstack/react-router'
import { getWorkerEnv } from '@/lib/worker-env'

// Everything (records, holds, photo bytes) is loaded only inside the server handler, so it stays
// in the Worker bundle; the built client JS is scanned for this in QA.
const handle = async ({ request }: { request: Request }) => {
  const { serveGuidePhoto } = await import('@/lib/visual-directions-photos.server')
  return serveGuidePhoto(request, await getWorkerEnv())
}

/** JM-075 guide photos. Fail closed: 404 unless the guide's gate is open. */
export const Route = createFileRoute('/visual-directions/$folder/$file')({
  server: {
    handlers: {
      // Every method is handled here so none can fall through to the 200 SSR app shell
      // (TanStack Start resolves `handlers[method] ?? handlers.ANY`): closed gate, unknown or
      // unmapped → 404 no-store; open gate → 405 Allow: GET, HEAD for non-read methods.
      GET: handle,
      HEAD: handle,
      ANY: handle,
    },
  },
})
