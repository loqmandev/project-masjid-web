/**
 * Hand-off for a server-rendered static island whose HTML comes from an async loader (JM-005 line page). During SSR the
 * loader stashes the HTML here and returns only an id, so the HTML is not also serialised into the loader data; the
 * component then reads it back by id in the same request. On the client the map is empty and the component keeps the
 * server DOM instead. Entries are short-lived (a render follows its loader at once); old ones are dropped on each stash.
 */
const stash = new Map<string, { html: string; at: number }>()
const TTL_MS = 60_000

export function stashIsland(html: string): string {
  const now = Date.now()
  for (const [k, v] of stash) if (now - v.at > TTL_MS) stash.delete(k)
  const id = crypto.randomUUID()
  stash.set(id, { html, at: now })
  return id
}

export function islandFromStash(id: string | null | undefined): string | null {
  return id ? (stash.get(id)?.html ?? null) : null
}
