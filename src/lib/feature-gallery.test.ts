// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Features from '@/components/Features'

// jsdom does not implement the native dialog lifecycle yet.
const dialog = HTMLDialogElement.prototype
const original = Object.getOwnPropertyDescriptors(dialog)
beforeEach(() => {
  dialog.showModal = function () { this.open = true }
  dialog.close = function () {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
})
afterEach(() => {
  cleanup()
  for (const key of ['showModal', 'close'] as const) {
    if (original[key]) Object.defineProperty(dialog, key, original[key])
    else Reflect.deleteProperty(dialog, key)
  }
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('feature screenshots', () => {
  it.each(['ms', 'en'] as const)('keeps full-image links, feature links and sample disclosures available in %s before hydration', locale => {
    const home = renderToStaticMarkup(createElement(Features, { locale }))
    expect(home).toContain('id="ciri"')
    expect(home).toContain(locale === 'ms' ? 'href="/ciri"' : 'href="/en/features"')
    expect(home).toContain('href="/panduan-tren"')
    expect(home).not.toMatch(/href="\/stesen\//)
    expect(home).toContain('href="/screens/features/saved.webp"')
    expect(home.match(/<img /g)).toHaveLength(6)
    const full = renderToStaticMarkup(createElement(Features, { locale, full: true }))
    expect(full.match(/<img /g)).toHaveLength(10)
    expect(full).toContain(locale === 'ms' ? 'href="/jejak-ibadah"' : 'href="/en/jejak-ibadah"')
    expect(full).toContain(locale === 'ms' ? 'menggunakan data ujian' : 'screenshots use sample data')
  })

  it('keeps the full view, caption and alt in sync across keyboard and touch navigation', () => {
    render(createElement(Features, { locale: 'en', full: true }))
    fireEvent.click(screen.getByRole('link', { name: /See full screen · Wishlist/ }))
    const viewer = screen.getByRole('dialog')
    const image = () => within(viewer).getByRole('img')
    expect(image().getAttribute('src')).toBe('/screens/features/saved.webp')
    expect(image().getAttribute('alt')).toMatch(/visit checkboxes/)
    fireEvent.keyDown(viewer, { key: 'ArrowRight' })
    expect(image().getAttribute('src')).toBe('/screens/features/profile.webp')
    expect(viewer.textContent).toContain('See which prayers')
    fireEvent.touchStart(image(), { touches: [{ clientX: 240, clientY: 110 }] })
    fireEvent.touchEnd(image(), { touches: [], changedTouches: [{ clientX: 30, clientY: 106 }] })
    expect(image().getAttribute('src')).toBe('/screens/features/sharing.webp')
    fireEvent.click(within(viewer).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps example conversations and programme registration separate from the main photos', () => {
    render(createElement(Features, { locale: 'ms', full: true }))
    fireEvent.click(screen.getByText('Lihat contoh perbualan'))
    const viewer = screen.getByRole('dialog')
    expect(viewer.textContent).toContain('Data ujian · Prayer Circle')
    expect(within(viewer).getByRole('img').getAttribute('src')).toBe('/screens/features/conversation.webp')
    fireEvent.click(within(viewer).getByRole('button', { name: 'Seterusnya' }))
    expect(viewer.textContent).toContain('Data ujian · Waktu solat')
    fireEvent.click(viewer)
    fireEvent.click(screen.getByText('Lihat contoh pendaftaran'))
    expect(screen.getByRole('dialog').textContent).toContain('Data ujian · Pendaftaran program')
    fireEvent.click(screen.getByRole('dialog'))
    fireEvent.click(screen.getByRole('link', { name: 'Lihat skrin penuh · Masjid dekat stesen' }))
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'ArrowRight' })
    expect(screen.getByRole('dialog').textContent).toContain('Masjid dan surau berdekatan')
    expect(screen.getByRole('dialog').textContent).not.toContain('Data ujian')
  })

  it('pages through visible cards and supports arrow keys on the homepage', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return Array.from(this.parentElement!.children).indexOf(this) * 320
    })
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(620)
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(1900)
    render(createElement(Features, { locale: 'en' }))
    const list = screen.getByRole('list')
    list.scrollTo = vi.fn()
    expect(screen.getByText('01–02 / 06')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(list.scrollTo).toHaveBeenCalledWith({ left: 640, behavior: 'instant' })
    fireEvent.scroll(list, { target: { scrollLeft: 1280 } })
    expect(screen.getByText('05–06 / 06')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next' }).hasAttribute('disabled')).toBe(true)
    fireEvent.keyDown(list, { key: 'ArrowLeft' })
    expect(list.scrollTo).toHaveBeenLastCalledWith({ left: 960, behavior: 'instant' })
  })
})
