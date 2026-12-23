import { describe, expect, test, vi } from 'vitest'
import { placePopover } from './place-popover'

const PLACEMENT = 'top-end'

vi.mock('@floating-ui/dom', () => ({
  autoUpdate: (_anchor: unknown, _popover: unknown, update: () => void) => {
    update()

    return () => undefined
  },
  computePosition: () => Promise.resolve({ x: 12, y: 34, placement: PLACEMENT }),
  offset: () => ({}),
  flip: () => ({}),
  shift: () => ({}),
  size: () => ({}),
  limitShift: () => ({}),
}))

describe('placePopover', () => {
  test('writes the position and the placement Floating UI resolved', async () => {
    const anchor = document.createElement('button')
    const popover = document.createElement('div')

    placePopover(anchor, popover)

    await vi.waitFor(() => expect(popover.dataset.placement).toBe(PLACEMENT))

    expect(popover.style.left).toBe('12px')
    expect(popover.style.top).toBe('34px')
  })
})
