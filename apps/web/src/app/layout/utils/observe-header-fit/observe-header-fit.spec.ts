import { afterEach, describe, expect, test, vi } from 'vitest'
import { buildHeader } from '@app/testing/build-header'
import { observeHeaderFit } from './observe-header-fit'

function stubResizeObserver() {
  const resize = { emit: () => undefined, disconnect: vi.fn() }

  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => undefined) {
        resize.emit = callback
      }

      observe = vi.fn()
      disconnect = resize.disconnect
    },
  )

  return resize
}

afterEach(() => vi.unstubAllGlobals())

describe('observeHeaderFit', () => {
  test('fits the header at once', () => {
    const header = buildHeader(700, [800, 600])

    const stop = observeHeaderFit(header)

    expect(header).toHaveAttribute('data-fit', 'labels')

    stop()
  })

  test('fits again when something appears in the header', async () => {
    const widths = [600, 600]
    const header = buildHeader(700, widths)

    const stop = observeHeaderFit(header)

    widths[0] = 800
    header.append(document.createElement('div'))

    await vi.waitFor(() => expect(header).toHaveAttribute('data-fit', 'labels'))

    stop()
  })

  test('fits again when a text of the header changes', async () => {
    const widths = [600, 600]
    const header = buildHeader(700, widths)
    const text = document.createTextNode('9:59')

    header.append(text)

    const stop = observeHeaderFit(header)

    widths[0] = 800
    text.data = '10:00:00'

    await vi.waitFor(() => expect(header).toHaveAttribute('data-fit', 'labels'))

    stop()
  })

  test('fits again when the box of the header changes', () => {
    const resize = stubResizeObserver()
    const widths = [600, 600]
    const header = buildHeader(700, widths)

    const stop = observeHeaderFit(header)

    widths[0] = 800
    resize.emit()

    expect(header).toHaveAttribute('data-fit', 'labels')

    stop()

    expect(resize.disconnect).toHaveBeenCalledOnce()
  })
})
