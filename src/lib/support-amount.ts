export const supportPresets = ['5', '10', '20', '50', '100'] as const
export const minimumSen = 500
export const maximumSen = 100_000

/** A comma before exactly three digits groups thousands, as in the RM1,000 this page shows; before one or two it is a decimal. */
function parseSen(raw: unknown): number | null {
  if (typeof raw !== 'string') return null
  const grouped = /^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d{1,2})?$/.test(raw)
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(grouped ? raw.replaceAll(',', '') : raw)
  return match && Number(match[1] + (match[2] ?? '').padEnd(2, '0'))
}

/** One source of truth for both the amount picker and the Worker. Never round a contribution. */
export function amountInSen(raw: unknown): number | null {
  const sen = parseSen(raw)
  return sen !== null && sen >= minimumSen && sen <= maximumSen ? sen : null
}

/** Which message explains a refused amount. An empty field asks for the minimum. */
export function amountProblem(raw: string): 'minimum' | 'maximum' | 'invalid' | null {
  if (!raw) return 'minimum'
  const sen = parseSen(raw)
  if (sen === null) return 'invalid'
  return sen < minimumSen ? 'minimum' : sen > maximumSen ? 'maximum' : null
}

export function formatRinggit(sen: number) {
  const digits = String(sen)
  const suffix = digits.endsWith('00') ? '' : `.${digits.slice(-2)}`
  return `RM${digits.slice(0, -2).replace(/\B(?=(?:\d{3})+$)/g, ',')}${suffix}`
}

/** CHIP's own payment page for one purchase: no other host, credentials, port, query or fragment. The docs show /p/<id>/;
 * real live purchases return /p/<id>/details/, so plain page names after the ID are allowed. */
export const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
export function isChipCheckout(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const id = value.split('/')[4]
  return !!id && uuid.test(id) && /^https:\/\/gate\.chip-in\.asia\/p\/[\da-f-]{36}\/(?:[a-z][a-z_-]{0,30}\/){0,2}$/i.test(value)
}
