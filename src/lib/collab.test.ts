// @vitest-environment jsdom
import { createElement, StrictMode } from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CollabBody, MissingCollab, resetCollabOpenBeacons, useCollabOpenBeacon } from '@/components/CollabPage'
import {
  collabAppUrl,
  collabDates,
  collabHasEnded,
  collabIntentUrl,
  collabRef,
  isCollabSlug,
  validateCollabIntro,
} from './collab'

vi.mock('@/components/Header', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
afterEach(() => {
  cleanup()
  resetCollabOpenBeacons()
})

const INTRO = {
  id: 'c1',
  slug: 'pts-2027',
  title: 'Jelajah Setem Masjid 2027',
  tagline: 'Collect stamps at masjids.',
  partner: { name: 'PTS', label: 'With PTS', logoUrl: 'https://media.example/logo.png' },
  country: 'MY',
  startsAt: '2027-01-01T00:00:00.000Z',
  endsAt: '2027-03-31T15:59:59.000Z',
  stampGoal: 10,
  heroImageUrl: null,
  bannerImageUrl: 'https://media.example/banner.jpg',
  consentText: 'consent',
  consentVersion: 3,
  privacyUrl: 'https://example.org/privacy',
  registrationFields: [],
}

describe('slug and ref', () => {
  it('slug rule matches the backend', () => {
    expect(isCollabSlug('pts-2027')).toBe(true)
    expect(isCollabSlug('a'.repeat(100))).toBe(true)
    for (const bad of ['a'.repeat(101), '', 'Upper', 'a_b', 'a--b', '-a', 'a-', 'a/b', '../x', 42, null]) expect(isCollabSlug(bad)).toBe(false)
  })
  it('ref must be 8 characters from the backend alphabet', () => {
    expect(collabRef('abcd2345')).toBe('abcd2345')
    for (const bad of ['abcd234', 'abcd23456', 'ABCD2345', 'abcd2340', 'abcdo234', 'abcd1234', 'abcdl234', 'abcdi234', '', null, 23456789]) {
      expect(collabRef(bad)).toBeNull()
    }
  })
  it('app links keep the ref; Android falls back to Play', () => {
    expect(collabAppUrl('pts-2027', 'abcd2345')).toBe('jejakmasjidmobile://collab/pts-2027?ref=abcd2345')
    expect(collabAppUrl('pts-2027', null)).toBe('jejakmasjidmobile://collab/pts-2027')
    const intent = collabIntentUrl('pts-2027', 'abcd2345')
    expect(intent).toMatch(/^intent:\/\/collab\/pts-2027\?ref=abcd2345#Intent;scheme=jejakmasjidmobile;package=my\.lonasoft\.jejakmasjidmobile;/)
    expect(intent).toContain('S.browser_fallback_url=https%3A%2F%2Fplay.google.com')
  })
})

describe('validateCollabIntro', () => {
  it('keeps only what the page shows', () => {
    const page = validateCollabIntro(INTRO, 'pts-2027')
    expect(page).toEqual({
      slug: 'pts-2027',
      title: 'Jelajah Setem Masjid 2027',
      tagline: 'Collect stamps at masjids.',
      partnerName: 'PTS',
      partnerLabel: 'With PTS',
      partnerLogoUrl: 'https://media.example/logo.png',
      startsAt: INTRO.startsAt,
      endsAt: INTRO.endsAt,
      bannerUrl: 'https://media.example/banner.jpg',
    })
    expect(JSON.stringify(page)).not.toContain('consent')
  })
  it('rejects a payload for another slug or without the required fields; drops non-https images', () => {
    expect(validateCollabIntro(INTRO, 'other')).toBeNull()
    expect(validateCollabIntro({ ...INTRO, title: '' }, 'pts-2027')).toBeNull()
    expect(validateCollabIntro({ ...INTRO, partner: null }, 'pts-2027')).toBeNull()
    expect(validateCollabIntro({ ...INTRO, endsAt: 'soon' }, 'pts-2027')).toBeNull()
    expect(validateCollabIntro([], 'pts-2027')).toBeNull()
    expect(validateCollabIntro({ ...INTRO, bannerImageUrl: 'javascript:alert(1)' }, 'pts-2027')?.bannerUrl).toBeNull()
  })
  it('dates are Malaysia time; ended is past endsAt', () => {
    expect(collabDates('2026-12-31T16:00:00.000Z', '2027-03-31T15:59:59.000Z')).toBe('1 Jan 2027 to 31 Mar 2027')
    expect(collabHasEnded(INTRO.endsAt, Date.parse('2027-04-01T00:00:00Z'))).toBe(true)
    expect(collabHasEnded(INTRO.endsAt, Date.parse('2027-02-01T00:00:00Z'))).toBe(false)
  })
})

describe('page', () => {
  const page = validateCollabIntro(INTRO, 'pts-2027')!
  it('published: banner, title, partner, dates and an app button with the ref', () => {
    render(createElement(CollabBody, { collab: page, refCode: 'abcd2345', now: Date.parse('2027-02-01T00:00:00Z') }))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(INTRO.title)
    expect(screen.getByTestId('collab-partner').textContent).toBe('With PTS')
    expect(screen.getByTestId('collab-dates').textContent).toBe('1 Jan 2027 to 31 Mar 2027')
    expect(screen.getByRole('link', { name: 'Open in Jejak Masjid' }).getAttribute('href')).toBe('jejakmasjidmobile://collab/pts-2027?ref=abcd2345')
    expect(screen.queryByText('This Collab has ended.')).toBeNull()
  })
  it('ended Collab says so', () => {
    render(createElement(CollabBody, { collab: page, refCode: null, now: Date.parse('2027-05-01T00:00:00Z') }))
    expect(screen.getByText('This Collab has ended.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open in Jejak Masjid' }).getAttribute('href')).toBe('jejakmasjidmobile://collab/pts-2027')
  })
  it('unknown Collab: plain not-found page', () => {
    render(createElement(MissingCollab))
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Collab not found')
  })
  it('beacon fires once per page load, even across re-mounts and StrictMode; not without a ref', () => {
    const send = vi.fn().mockResolvedValue(null)
    function Probe({ refCode }: { refCode: string | null }) {
      useCollabOpenBeacon('pts-2027', refCode, send)
      return null
    }
    const first = render(createElement(StrictMode, null, createElement(Probe, { refCode: 'abcd2345' })))
    first.rerender(createElement(StrictMode, null, createElement(Probe, { refCode: 'abcd2345' })))
    first.unmount()
    render(createElement(Probe, { refCode: 'abcd2345' }))
    render(createElement(Probe, { refCode: null }))
    expect(send).toHaveBeenCalledTimes(1)
    expect(send).toHaveBeenCalledWith({ slug: 'pts-2027', ref: 'abcd2345' })
  })
})
