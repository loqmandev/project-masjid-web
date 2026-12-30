// @vitest-environment jsdom
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import RailGuide from '@/components/RailGuide'
import { LinePageView } from '@/components/StationPages'
import { getStationData } from './blog-posts'
import { railGuide, RAIL_POST_SLUG } from './rail-guide'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
afterEach(cleanup)

describe('Rail guide controls', () => {
  it('lets visitors search for a stop, follow a suggestion and recover from an empty search', () => {
    const data = railGuide(getStationData(RAIL_POST_SLUG)!, true)
    render(createElement(RailGuide, { data }))
    const input = screen.getByRole('searchbox')
    fireEvent.change(input, { target: { value: 'pasar seni' } })
    const result = screen.getByRole('link', { name: /pasar seni/i })
    expect(result.getAttribute('href')).toBe('/stesen/pasar-seni')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(result)
    fireEvent.keyDown(result, { key: 'Escape' })
    expect(document.activeElement).toBe(input)
    expect(screen.queryByRole('link', { name: /pasar seni/i })).toBeNull()
    fireEvent.change(input, { target: { value: 'unmatched station' } })
    expect(screen.getByRole('status').textContent).toContain('Tiada padanan')
    expect(screen.getByRole('link', { name: 'Lihat semua laluan' }).getAttribute('href')).toBe('#laluan')
  })
  it('keeps the reversed station list in keyboard and reading order', () => {
    const html = '<button hidden class="rg-reverse">Tukar arah</button><ol class="sx-st"><li>A</li><li>B</li></ol>'
    render(createElement(LinePageView, { html }))
    const button = screen.getByRole('button', { name: 'Tukar arah' })
    fireEvent.click(button)
    expect(screen.getByRole('list').textContent).toBe('BA')
    fireEvent.click(button)
    expect(screen.getByRole('list').textContent).toBe('AB')
  })
})
