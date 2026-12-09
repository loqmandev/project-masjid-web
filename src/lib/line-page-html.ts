import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { LinePageBody } from '@/components/StationPages'
import { jsonLdScript } from './jsonld'
import { type LinePage, lineJsonLd } from './stations'

/** Server only: the /laluan page body as static HTML, followed by its JSON-LD (so the JSON-LD is sent once). */
export function renderLinePageHtml(page: LinePage, wishlist: boolean): string {
  return (
    renderToStaticMarkup(createElement(LinePageBody, { page, wishlist })) +
    `<script type="application/ld+json">${jsonLdScript(lineJsonLd(page))}</script>`
  )
}
