import { MAIN_CONTENT_ID, PAGE_HEADING_SELECTOR } from '../../constants'

export function focusPage() {
  const main = document.getElementById(MAIN_CONTENT_ID)

  const heading = main?.querySelector(PAGE_HEADING_SELECTOR)

  if (heading) heading.tabIndex = -1

  const target = heading ?? main

  target?.focus({ preventScroll: true })
}
