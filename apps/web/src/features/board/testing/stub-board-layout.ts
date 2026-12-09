import { vi } from 'vitest'

const COLUMN_STEP = 300
const COLUMN_WIDTH = 280
const COLUMN_HEIGHT = 800
const HEADER_HEIGHT = 60
const CARD_STEP = 100
const CARD_HEIGHT = 90

function toRect(left: number, top: number, width: number, height: number): DOMRect {
  const rect = {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
  }

  return { ...rect, toJSON: () => rect }
}

function indexIn(element: Element) {
  return Array.from(element.parentElement?.children ?? []).indexOf(element)
}

function rectOf(element: Element) {
  if (element instanceof HTMLLIElement) {
    const column = element.closest('section')

    const left = column ? indexIn(column) * COLUMN_STEP : 0
    const top = HEADER_HEIGHT + indexIn(element) * CARD_STEP

    return toRect(left, top, COLUMN_WIDTH, CARD_HEIGHT)
  }

  if (element instanceof HTMLElement && element.tagName === 'SECTION') {
    return toRect(indexIn(element) * COLUMN_STEP, 0, COLUMN_WIDTH, COLUMN_HEIGHT)
  }

  const overlay = [element, element.parentElement].find(
    (candidate) =>
      candidate instanceof HTMLElement && candidate.style.position === 'fixed',
  )

  if (overlay instanceof HTMLElement) {
    const { left, top, width, height } = overlay.style

    return toRect(
      Number.parseFloat(left) || 0,
      Number.parseFloat(top) || 0,
      Number.parseFloat(width) || 0,
      Number.parseFloat(height) || 0,
    )
  }

  return toRect(0, 0, 0, 0)
}

export function stubBoardLayout() {
  return vi
    .spyOn(Element.prototype, 'getBoundingClientRect')
    .mockImplementation(function stubbedRect(this: Element) {
      return rectOf(this)
    })
}
