import { describe, expect, test } from 'vitest'
import { LIST_OPTIONS as COMBOBOX_OPTIONS } from '@ui/components/combobox-field/constants'
import { LIST_OPTIONS as MULTI_SELECT_OPTIONS } from '@ui/components/multi-select-field/constants'
import { getShownHeight, placePanel } from '@ui/testing/place-panel'

const LIST_MAX_HEIGHT = 256
const LONG_LIST = 400
const SHORT_LIST = 40

const PANELS = [
  { name: 'combobox list', options: COMBOBOX_OPTIONS },
  { name: 'multi-select list', options: MULTI_SELECT_OPTIONS },
]

function createScene(
  anchorTop: number,
  windowHeight: number,
  contentHeight = LONG_LIST,
) {
  return { anchorTop, windowHeight, contentHeight, maxHeight: LIST_MAX_HEIGHT }
}

describe.each(PANELS)('fitBesideAnchor of the $name', ({ options }) => {
  test('leaves a list that fits below its anchor where it was', async () => {
    const list = document.createElement('ul')

    const position = await placePanel(list, options, createScene(100, 900))

    expect(position).toEqual({ top: 144, height: 256, placement: 'bottom-start' })
  })

  test('opens below, up to the edge of the window, when there is more room', async () => {
    const list = document.createElement('ul')

    const position = await placePanel(list, options, createScene(150, 360))

    expect(position).toEqual({ top: 194, height: 166, placement: 'bottom-start' })
  })

  test('opens above, clear of the anchor, when there is more room there', async () => {
    const list = document.createElement('ul')

    const position = await placePanel(list, options, createScene(250, 400))

    expect(position).toEqual({ top: 0, height: 246, placement: 'top-start' })
  })

  test('keeps its side while the list gets shorter and longer', async () => {
    const list = document.createElement('ul')
    const placements = []

    for (const contentHeight of [LONG_LIST, SHORT_LIST, LONG_LIST, SHORT_LIST]) {
      const scene = createScene(250, 400, contentHeight)
      const { placement, top, height } = await placePanel(list, options, scene)

      placements.push([placement, top + height])
    }

    expect(placements).toEqual(Array(4).fill(['top-start', 246]))
  })

  test('moves once to the roomier side when a short list outgrows its own', async () => {
    const list = document.createElement('ul')
    const placements = []

    for (const contentHeight of [SHORT_LIST, LONG_LIST, SHORT_LIST, LONG_LIST]) {
      const scene = createScene(250, 400, contentHeight)
      const { placement } = await placePanel(list, options, scene)

      placements.push(placement)
    }

    expect(placements).toEqual([
      'bottom-start',
      'top-start',
      'top-start',
      'top-start',
    ])
  })

  test('gives the height back when the window grows', async () => {
    const list = document.createElement('ul')

    await placePanel(list, options, createScene(150, 360))
    const position = await placePanel(list, options, createScene(150, 900))

    expect(position.height).toBe(LIST_MAX_HEIGHT)
  })

  test('returns below when the window grows enough there', async () => {
    const list = document.createElement('ul')

    await placePanel(list, options, createScene(250, 400))
    const position = await placePanel(list, options, createScene(250, 900))

    expect(position).toEqual({ top: 294, height: 256, placement: 'bottom-start' })
  })

  test('keeps the scroll of a limited list', async () => {
    const list = document.createElement('ul')
    const scene = createScene(150, 360)
    let scrollTop = 0

    Object.defineProperty(list, 'scrollTop', {
      get: () =>
        Math.min(scrollTop, scene.contentHeight - getShownHeight(list, scene)),
      set: (value: number) => {
        scrollTop = value
        scrollTop = list.scrollTop
      },
    })
    await placePanel(list, options, scene)
    list.scrollTop = 200
    await placePanel(list, options, scene)

    expect(list.scrollTop).toBe(200)
  })

  test('leaves the window together with its anchor', async () => {
    const list = document.createElement('ul')

    const { top } = await placePanel(list, options, createScene(-600, 900))

    expect(top).toBe(-556)
  })
})
