import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, CircleCheck, Download, Heart, Maximize2, X } from 'lucide-react'
import { Container } from './ui/Section'
import { SITE } from '@/lib/site'
import { SUPPORT_ALTERNATES, t, type Locale } from '@/lib/i18n'
import { amountInSen, amountProblem, formatRinggit, isChipCheckout, supportPresets } from '@/lib/support-amount'
import './development-support.css'

const qr = '/support/duitnow-41c96cdc.png'
const checkoutPath = '/api/development-support'

function DuitNow({ locale }: { locale: Locale }) {
  const copy = t(locale).development
  const zoom = useRef<HTMLDialogElement>(null)
  const save = <a href={qr} download="Jejak-Masjid-DuitNow.png"><Download aria-hidden="true" />{copy.save}</a>
  const expand = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!zoom.current?.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    zoom.current.showModal()
  }
  return <section aria-labelledby="duitnow-title" className="ds-qr">
    <h2 id="duitnow-title">DuitNow QR</h2>
    <p className="ds-hint">{copy.scan}</p>
    <a className="ds-image" href={qr} onClick={expand} aria-describedby="support-terms">
      <img width={600} height={800} loading="lazy" decoding="async" src={qr} alt={`${copy.expand} DuitNow QR · ${SITE.legalName}`} />
    </a>
    <div className="ds-tools">{save}<a href={qr} onClick={expand}><Maximize2 aria-hidden="true" />{copy.expand}</a></div>
    <dialog ref={zoom} className="ds-dialog ds-zoom" aria-label="DuitNow QR">
      <button type="button" className="ds-close" aria-label={copy.close} onClick={() => zoom.current?.close()}><X /></button>
      <img src={qr} width={600} height={800} loading="lazy" decoding="async" alt={`DuitNow QR · ${SITE.legalName}`} />
      <p className="ds-hint">{copy.verify}</p><div className="ds-tools">{save}</div>
    </dialog>
  </section>
}

function Chip({ locale, enabled }: { locale: Locale; enabled: boolean }) {
  const copy = t(locale).development
  const [choice, setChoice] = useState<string>(supportPresets[0])
  const [custom, setCustom] = useState('')
  const [touched, setTouched] = useState(false)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const options = useRef<HTMLFieldSetElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const leaving = useRef(false)
  const flight = useRef<AbortController | null>(null)
  const variable = choice === 'custom'
  const amount = variable ? custom : choice
  const sen = amountInSen(amount)
  // Typing more can fix a low or unfinished amount, so those wait for blur. It cannot fix one over the maximum.
  const refused = variable ? amountProblem(custom) : null
  const error = refused !== null && (touched || refused === 'maximum')
  const display = sen === null ? '' : formatRinggit(sen)

  useEffect(() => {
    // The browser can tick an amount React has not seen: a tap before hydration, a reload, or Back. The ticked
    // amount must always be the one charged, so take it from the page.
    const readTicked = () => {
      const ticked = options.current?.querySelector<HTMLInputElement>('input:checked')
      if (ticked) setChoice(ticked.value)
    }
    readTicked()
    dialog.current?.querySelector('form')?.reset()
    const shown = (event: PageTransitionEvent) => {
      // Coming back from CHIP can restore this page exactly as it was left: open dialog, "Opening CHIP…".
      if (event.persisted) {
        leaving.current = false
        dialog.current?.close()
      }
      readTicked()
    }
    window.addEventListener('pageshow', shown)
    return () => window.removeEventListener('pageshow', shown)
  }, [])

  function review() {
    if (sen !== null) return dialog.current?.showModal()
    setTouched(true)
    field.current?.focus()
  }

  function resetCheckout() {
    // Closed while CHIP is still loading: stay here.
    if (leaving.current) window.stop()
    leaving.current = false
    flight.current?.abort()
    flight.current = null
    dialog.current?.querySelector('form')?.reset()
    setPending(false)
    setProblem('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!enabled || !dialog.current?.open || flight.current || sen === null) return
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim()
    const controller = new AbortController()
    flight.current = controller
    setPending(true)
    setProblem('')
    const timer = setTimeout(() => controller.abort(), 14000)
    try {
      const response = await fetch(checkoutPath, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, email, locale }), signal: controller.signal,
        redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      })
      if (flight.current !== controller || !dialog.current?.open) return
      if (!response.ok) {
        // The amount is already checked here, so a 400 means the server did not accept the email.
        setProblem(response.status === 429 ? copy.limited : response.status === 400 ? copy.checkEmail : copy.retry)
        return
      }
      const { checkout } = await response.json() as { checkout?: string }
      if (flight.current !== controller || !dialog.current?.open) return
      if (!isChipCheckout(checkout)) throw new Error('Unexpected checkout URL')
      leaving.current = true
      window.location.assign(checkout)
    } catch {
      leaving.current = false
      if (flight.current === controller) setProblem(copy.retry)
    } finally {
      clearTimeout(timer)
      if (flight.current === controller && !leaving.current) {
        flight.current = null
        setPending(false)
      }
    }
  }

  return <section className="ds-chip" aria-labelledby="chip-title">
    <h2 id="chip-title">{copy.chip}</h2>
    <p className="ds-hint" id="chip-help">{copy.choose}</p>
    <fieldset ref={options} aria-describedby="chip-help support-terms">
      <legend className="sr-only">{copy.group}</legend>
      <div className="ds-options">
        {[...supportPresets, 'custom'].map(value => <label key={value}>
          <input className="sr-only" type="radio" name="support-amount" value={value} checked={choice === value}
            onChange={() => { setChoice(value); setTouched(false) }} />
          <span>{value === 'custom' ? copy.custom : `RM${value}`}</span>
        </label>)}
      </div>
    </fieldset>
    {variable && <div className="ds-custom">
      <label htmlFor="support-custom">{copy.amount}</label>
      <div className="ds-field"><span>RM</span>
        <input ref={field} id="support-custom" type="text" inputMode="decimal" autoComplete="off" placeholder="5.00"
          aria-invalid={error} aria-describedby={error ? 'chip-help support-error' : 'chip-help'} value={custom}
          onChange={event => { setCustom(event.target.value.trim()); setTouched(false) }} onBlur={() => setTouched(true)} />
      </div>
      {error && <p className="ds-error" id="support-error" role="alert">{copy[refused]}</p>}
    </div>}
    <button type="button" className="ds-primary" aria-haspopup="dialog" disabled={!enabled || pending}
      aria-describedby="support-terms" onClick={review}
      // Keep focus in the amount field: its blur message would push this button away before the press ends.
      onMouseDown={event => event.preventDefault()}>
      {copy.proceed}{display && ` · ${display}`}<ArrowRight aria-hidden="true" />
    </button>
    {!enabled && <p className="ds-hint">{copy.unavailable}</p>}
    {enabled && <>
      <noscript>{copy.js}</noscript>
      <dialog className="ds-dialog" ref={dialog} aria-labelledby="support-review" onClose={resetCheckout}>
        <button className="ds-close" type="button" aria-label={copy.close} onClick={() => dialog.current?.close()}><X /></button>
        <h2 id="support-review">{copy.review}</h2>
        <p className="ds-total">{display}</p>
        <p className="ds-hint">{copy.title} · {copy.once} · {copy.nonRefundable}</p>
        <form method="post" action={checkoutPath} onSubmit={submit}>
          <label htmlFor="support-email">{copy.email}</label>
          <input id="support-email" name="email" type="email" autoComplete="email" aria-describedby="chip-privacy"
            maxLength={254} required readOnly={pending} />
          <p id="chip-privacy" className="ds-hint">{copy.privacy}</p>
          {problem && <p role="alert" className="ds-error">{problem}</p>}
          <button className="ds-primary" type="submit" disabled={pending || sen === null}>{pending ? copy.pending : copy.proceed}</button>
        </form>
      </dialog>
    </>}
  </section>
}

/** Homepage banner. It keeps the #sokong anchor because /#sokong and /en#sokong were shared before the page existed. */
export function SupportBanner({ locale }: { locale: Locale }) {
  const copy = t(locale).development
  return <section id="sokong" aria-labelledby="support-title" className="pt-20 sm:pt-28">
    <Container>
      <div className="ds-card">
        <div className="ds-story ds-banner">
          <div className="ds-copy">
            <h2 id="support-title">{copy.title}</h2>
            <p>{copy.intro}</p><p>{copy.purpose}</p>
            <a className="ds-go" href={SUPPORT_ALTERNATES[locale]}>{copy.go}<ArrowRight aria-hidden="true" /></a>
          </div>
          <img src="/support/support-skyline.svg" alt="" width={560} height={204} loading="lazy" decoding="async" />
        </div>
      </div>
    </Container>
  </section>
}

/** The full contribution card, on /sokong and /en/support-us. */
export default function DevelopmentSupport({ locale, enabled }: { locale: Locale; enabled: boolean }) {
  const copy = t(locale).development
  return <section aria-labelledby="support-title" className="pt-8 sm:pt-12">
    <Container>
      <div className="ds-card">
        <div className="ds-story">
          <div className="ds-copy">
            <p className="ds-label"><Heart aria-hidden="true" />{copy.label}</p>
            <h1 id="support-title" className="jm-display">{copy.title}</h1>
            <p>{copy.intro}</p><p>{copy.purpose}</p>
          </div>
          <img src="/support/support-skyline.svg" alt="" width={560} height={204} decoding="async" />
        </div>
        <div className="ds-panel">
          <div id="support-terms"><span><CircleCheck aria-hidden="true" />{copy.once}</span><strong>{copy.nonRefundable}*</strong></div>
          <div className="ds-methods">
            <DuitNow locale={locale} />
            <div className="ds-divider">{copy.or}</div>
            <Chip enabled={enabled} locale={locale} />
          </div>
          <p className="ds-terms">*{copy.terms}</p>
        </div>
      </div>
    </Container>
  </section>
}
