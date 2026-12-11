import { createFileRoute, redirect } from '@tanstack/react-router'

/** Retired 2026-12: the collaboration page became Partners. 301 so links and search results follow it. */
export const Route = createFileRoute('/kolaborasi')({
  beforeLoad: () => { throw redirect({ href: '/rakan', statusCode: 301, reloadDocument: true }) },
})
