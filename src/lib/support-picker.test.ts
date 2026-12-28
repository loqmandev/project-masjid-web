// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DevelopmentSupport from '@/components/DevelopmentSupport'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
})
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

function mount(enabled = true) {
  const { container } = render(createElement(DevelopmentSupport, { enabled, locale: 'en' }))
  const button = container.querySelector<HTMLButtonElement>('.ds-chip > button')!
  return { button, container }
}

describe('CHIP review', () => {
  it('never collects email without a configured gateway', () => {
    const { button, container } = mount(false)
    expect(button.disabled).toBe(true)
    expect(container.querySelector('input[type=email]')).toBeNull()
    expect(container.querySelector('a[download]')).not.toBeNull()
  })
  it('rejects malformed values and forgets the custom amount when a preset is selected', () => {
    const { button } = mount()
    fireEvent.click(screen.getByText('Custom'))
    const field = screen.getByLabelText('Custom amount', { selector: 'input' })
    const dialog = document.querySelector<HTMLDialogElement>('.ds-chip dialog')!
    for (const value of ['4.99', '-10', '5.999', '1e2', '0', '5.', '']) {
      fireEvent.change(field, { target: { value } })
      expect(screen.queryByRole('alert')).toBeNull()
      fireEvent.click(button)
      expect(dialog.open).toBeFalsy()
      expect(document.activeElement).toBe(field)
      expect(screen.getByRole('alert')).toBeTruthy()
    }
    // A prevented mousedown leaves focus in the field, so no blur message moves the button mid-press.
    expect(fireEvent.mouseDown(button)).toBe(false)
    fireEvent.change(field, { target: { value: '4.99' } })
    fireEvent.blur(field)
    expect(screen.getByRole('alert').textContent).toMatch(/minimum/)
    fireEvent.change(field, { target: { value: '8.45' } })
    expect(button.textContent).toContain('RM8.45')
    expect(button.disabled).toBe(false)
    fireEvent.click(screen.getByText('RM20'))
    expect(button.textContent).toContain('RM20')
    expect(button.textContent).not.toContain('8.45')
  })
  it('explains the RM1,000 maximum as soon as it is passed and accepts exactly RM1,000', () => {
    const { button } = mount()
    fireEvent.click(screen.getByText('Custom'))
    const field = screen.getByLabelText('Custom amount', { selector: 'input' })
    for (const value of ['1000.01', '1,500', '5000', '9'.repeat(300)]) {
      fireEvent.change(field, { target: { value } })
      fireEvent.click(button)
      expect(document.querySelector<HTMLDialogElement>('.ds-chip dialog')!.open).toBeFalsy()
      expect(screen.getByRole('alert').textContent).toMatch(/maximum per CHIP payment is RM1,000.*DuitNow QR/)
    }
    fireEvent.change(field, { target: { value: '1000' } })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(button.textContent).toContain('RM1,000')
    fireEvent.change(field, { target: { value: '1,000 ' } })
    expect(button.textContent).toContain('RM1,000')
  })
  it.each(['50', 'custom'])('charges what the browser shows ticked (%s) after an early tap, a reload or Back', async value => {
    const container = document.body.appendChild(document.createElement('div'))
    const ui = createElement(DevelopmentSupport, { enabled: true, locale: 'en' })
    container.innerHTML = renderToString(ui)
    const radio = container.querySelector<HTMLInputElement>(`input[value="${value}"]`)!
    radio.checked = true
    render(ui, { container, hydrate: true })
    const button = container.querySelector<HTMLButtonElement>('.ds-chip > button')!
    expect(radio.checked).toBe(true)
    if (value === 'custom') expect(container.querySelector('#support-custom')).not.toBeNull()
    else expect(button.textContent).toContain('RM50')
    expect(button.textContent).not.toMatch(/RM5$/)
    // Some browsers restore the form only once the page has loaded.
    container.querySelector<HTMLInputElement>('input[value="20"]')!.checked = true
    fireEvent(window, new Event('pageshow'))
    await waitFor(() => expect(button.textContent).toContain('RM20'))
  })
  it('stays on the page when the dialog is closed while CHIP is loading', async () => {
    const stop = vi.spyOn(window, 'stop').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ checkout: 'https://gate.chip-in.asia/p/11111111-2222-3333-4444-555555555555/' })))
    vi.spyOn(console, 'error').mockImplementation(() => {}) // jsdom cannot navigate
    const { button, container } = mount()
    fireEvent.click(button)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.org' } })
    fireEvent.submit(container.querySelector('form')!)
    await new Promise(done => setTimeout(done, 20))
    expect(stop).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(stop).toHaveBeenCalledOnce()
    expect(button.disabled).toBe(false)
  })
  it('names the amount group on its own', () => {
    mount()
    expect(screen.getByRole('group', { name: 'Contribution amount' })).toBeTruthy()
  })
  it('says to check the email when the server refuses it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 400 })))
    const { button, container } = mount()
    fireEvent.click(button)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example' } })
    fireEvent.submit(container.querySelector('form')!)
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/check your email/))
  })
  it('stays busy while leaving for CHIP and is usable again when the browser restores the page', async () => {
    const checkout = 'https://gate.chip-in.asia/p/11111111-2222-3333-4444-555555555555/details/'
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ checkout })))
    vi.spyOn(console, 'error').mockImplementation(() => {}) // jsdom cannot navigate
    const { button, container } = mount()
    fireEvent.click(button)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'reader@example.org' } })
    fireEvent.submit(container.querySelector('form')!)
    await new Promise(done => setTimeout(done, 20))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByText('Opening CHIP…')).toBeTruthy()
    expect(button.disabled).toBe(true)
    const back = new Event('pageshow')
    Object.defineProperty(back, 'persisted', { value: true })
    fireEvent(window, back)
    await waitFor(() => expect(button.disabled).toBe(false))
    expect(container.querySelector<HTMLDialogElement>('.ds-chip dialog')!.open).toBe(false)
  })
  it('reviews first; only posts exact amount, email and locale once; handles rate limiting and clears on close', async () => {
    let resolve!: (response: Response) => void
    const send = vi.fn(() => new Promise<Response>(done => { resolve = done }))
    vi.stubGlobal('fetch', send)
    const { button, container } = mount()
    fireEvent.click(screen.getByText('Custom'))
    fireEvent.change(screen.getByLabelText('Custom amount', { selector: 'input' }), { target: { value: '10.25' } })
    fireEvent.click(button)
    expect(send).not.toHaveBeenCalled()
    const email = screen.getByLabelText('Email') as HTMLInputElement
    fireEvent.change(email, { target: { value: 'reader@example.org' } })
    const form = container.querySelector('form')!
    fireEvent.submit(form); fireEvent.submit(form)
    expect(send).toHaveBeenCalledOnce()
    expect(send).toHaveBeenCalledWith('/api/development-support', expect.objectContaining({ method: 'POST',
      body: JSON.stringify({ amount: '10.25', email: 'reader@example.org', locale: 'en' }),
    }))
    resolve(new Response(null, { status: 429 }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/Too many/))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(email.value).toBe('')
    expect(button.disabled).toBe(false)
  })
})
