import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'
import { CALENDAR_OPTIONS } from '@ui/components/date-field/constants'
import { placePanel } from '@ui/testing/place-panel'
import { AVAILABLE_HEIGHT_PROPERTY } from '@ui/utils/limit-height/constants'
import { POPOVER_OPTIONS } from '@ui/utils/place-popover/constants'

const CONTENT_HEIGHT = 490

const PANELS = [
  { name: 'calendar', options: CALENDAR_OPTIONS, padding: 8 },
  { name: 'menu', options: POPOVER_OPTIONS, padding: 0 },
]

const HEIGHT_CAPS = [
  { name: 'date-field', property: 'max-block-size' },
  { name: 'combobox-field', property: 'max-height' },
  { name: 'multi-select-field', property: 'max-height' },
  { name: 'menu', property: 'max-height' },
]

function readStyles(component: string) {
  const file = join(
    import.meta.dirname,
    '../../components',
    component,
    `${component}.module.css`,
  )

  return readFileSync(file, 'utf8')
}

function createScene(anchorTop: number, windowHeight: number) {
  return { anchorTop, windowHeight, contentHeight: CONTENT_HEIGHT }
}

describe.each(PANELS)('fitToWindow of the $name', ({ options, padding }) => {
  test('leaves a panel that fits next to its anchor where it was', async () => {
    const panel = document.createElement('div')

    const { top, height, placement } = await placePanel(
      panel,
      options,
      createScene(100, 900),
    )

    expect(placement).toBe('bottom-start')
    expect(top).toBe(144)
    expect(height).toBe(CONTENT_HEIGHT)
  })

  test('moves a panel that fits on neither side over its anchor', async () => {
    const panel = document.createElement('div')

    const { top, height } = await placePanel(panel, options, createScene(400, 900))

    expect(height).toBe(CONTENT_HEIGHT)
    expect(top).toBeGreaterThanOrEqual(padding)
    expect(top + height).toBeLessThanOrEqual(900 - padding)
    expect(top).toBeLessThan(440)
    expect(top + height).toBeGreaterThan(400)
  })

  test('limits the height in a window lower than the panel', async () => {
    const panel = document.createElement('div')

    const { top, height } = await placePanel(panel, options, createScene(150, 360))

    expect(top).toBe(padding)
    expect(height).toBe(360 - padding * 2)
  })

  test('gives the height back when the window grows', async () => {
    const panel = document.createElement('div')

    await placePanel(panel, options, createScene(150, 360))
    const { height } = await placePanel(panel, options, createScene(150, 900))

    expect(height).toBe(CONTENT_HEIGHT)
  })

  test('leaves the window above together with its anchor', async () => {
    const panel = document.createElement('div')

    const { top } = await placePanel(panel, options, createScene(-600, 900))

    expect(top).toBe(-556)
  })

  test('leaves the window below together with its anchor', async () => {
    const panel = document.createElement('div')

    const { top } = await placePanel(panel, options, createScene(1500, 900))

    expect(top).toBe(1006)
  })
})

describe('the styles of the floating panels', () => {
  test.each(HEIGHT_CAPS)(
    'caps the height of $name by the available height',
    ({ name, property }) => {
      const declaration = new RegExp(
        `${property}:[^;]*var\\(${AVAILABLE_HEIGHT_PROPERTY}`,
      )

      expect(readStyles(name)).toMatch(declaration)
    },
  )
})
