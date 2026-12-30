// @vitest-environment jsdom
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HeroAlbum } from '@/components/HeroAlbum'

function motionPreference(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: reduced && query === '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

const button = (name: string) => screen.getByRole('button', { name })
const caption = () => document.querySelector('.jm-album [aria-live]')?.textContent

// jsdom does not fetch images, so complete them individually.
const print = (name: string) => document.querySelector<HTMLImageElement>(`[data-mosque="${name}"] img`)!

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('homepage mosque album', () => {
  it.each(['ms', 'en'] as const)('includes the Wilayah postcard in the %s server HTML', locale => {
    const html = renderToStaticMarkup(createElement(HeroAlbum, { locale }))
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect(doc.querySelector('.jm-album [aria-live]')?.textContent).toContain('Masjid Wilayah Persekutuan')
    expect(doc.querySelectorAll('.jm-photo')).toHaveLength(1)
    expect(doc.querySelector('.jm-album .jm-photo')?.getAttribute('src')).toBe('/revamp/wilayah.webp')
  })

  it.each([
    ['ms', 'Foto seterusnya', 'Jeda tayangan slaid', 'Mainkan tayangan slaid'],
    ['en', 'Next photo', 'Pause slideshow', 'Play slideshow'],
  ] as const)('provides localized controls and stays paused until resumed in %s', (locale, next, pause, play) => {
    motionPreference(false)
    vi.useFakeTimers()
    render(createElement(HeroAlbum, { locale }))
    expect(button(next)).toBeTruthy()
    fireEvent.click(button(pause))
    act(() => { vi.advanceTimersByTime(30_000) })
    expect(caption()).toContain('Masjid Wilayah Persekutuan')
    fireEvent.click(button(play))
    expect(button(pause)).toBeTruthy()
  })

  it('keeps the current print until the next photo loads and retires it after the turn', () => {
    motionPreference(false)
    vi.useFakeTimers()
    const { container } = render(createElement(HeroAlbum, { locale: 'en' }))
    act(() => { vi.advanceTimersToNextTimer() })
    const original = print('putra')
    expect(original.getAttribute('src')).toBe('/revamp/putra.webp')
    expect(caption()).toContain('Masjid Wilayah Persekutuan')
    fireEvent.load(original)
    expect(caption()).toContain('Masjid Putra, Putrajaya')
    expect(container.querySelectorAll('.jm-turn, .jm-arrival')).toHaveLength(2)
    act(() => { vi.advanceTimersToNextTimer() })
    expect(container.querySelectorAll('.jm-turn, .jm-arrival')).toHaveLength(1)
    expect(container.querySelector('.jm-arrival .jm-photo')).toBe(original)
  })

  it('ignores an in-flight automatic change after pause and keeps the current photo if the next one fails', () => {
    motionPreference(false)
    vi.useFakeTimers()
    render(createElement(HeroAlbum, { locale: 'en' }))
    act(() => { vi.advanceTimersToNextTimer() })
    fireEvent.click(button('Pause slideshow'))
    fireEvent.load(print('putra'))
    expect(caption()).toContain('Masjid Wilayah Persekutuan')
    fireEvent.click(button('Play slideshow'))
    act(() => { vi.advanceTimersToNextTimer() })
    expect(caption()).toContain('Masjid Putra')
    act(() => { vi.advanceTimersToNextTimer() })
    act(() => { vi.advanceTimersToNextTimer() })
    fireEvent.error(print('kk'))
    expect(caption()).toContain('Masjid Putra')
    expect(button('Play slideshow')).toBeTruthy()
  })

  it('pauses when browsing manually and wraps back to the first photo', () => {
    motionPreference(false)
    vi.useFakeTimers()
    render(createElement(HeroAlbum, { locale: 'en' }))
    fireEvent.click(button('Previous photo'))
    fireEvent.load(print('kudat'))
    expect(caption()).toContain('Kudat, Sabah')
    expect(button('Play slideshow')).toBeTruthy()
    act(() => { vi.advanceTimersByTime(30_000) })
    fireEvent.keyDown(button('Previous photo'), { key: 'ArrowRight' })
    fireEvent.load(print('wilayah'))
    expect(caption()).toContain('Masjid Wilayah Persekutuan')
  })

  it('keeps reduced motion still and lets readers browse by button and arrow key', () => {
    motionPreference(true)
    vi.useFakeTimers()
    render(createElement(HeroAlbum, { locale: 'en' }))
    act(() => { vi.advanceTimersByTime(30_000) })
    expect(caption()).toContain('Masjid Wilayah Persekutuan')
    fireEvent.load(print('putra'))
    fireEvent.load(print('wilayah'))
    fireEvent.click(button('Next photo'))
    expect(caption()).toContain('Masjid Putra')
    expect(document.querySelector('.jm-turn')).toBeNull()
    fireEvent.keyDown(button('Next photo'), { key: 'ArrowLeft' })
    expect(caption()).toContain('Masjid Wilayah Persekutuan')
  })
})
