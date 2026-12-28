// @vitest-environment jsdom
import { createElement } from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DevelopmentSupport from '@/components/DevelopmentSupport'

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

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
    for (const value of ['4.99', '-10', '5.999', '1e2', '0', '5.', '']) {
      fireEvent.change(field, { target: { value } })
      expect(button.disabled).toBe(true)
    }
    fireEvent.change(field, { target: { value: '8.45' } })
    expect(button.textContent).toContain('RM8.45')
    expect(button.disabled).toBe(false)
    fireEvent.click(screen.getByText('RM20'))
    expect(button.textContent).toContain('RM20')
    expect(button.textContent).not.toContain('8.45')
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
