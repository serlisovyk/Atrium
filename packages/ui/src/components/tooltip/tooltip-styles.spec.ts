import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const tooltipCss = readFileSync(
  join(import.meta.dirname, 'tooltip.module.css'),
  'utf8',
)

describe('Tooltip styles', () => {
  test('lets a container stretch the anchored button like its neighbours', () => {
    expect(tooltipCss).toMatch(/display: var\(--tooltip-anchor-display, block\);/)
  })

  test('lets a container hide the tooltips of buttons whose label it shows', () => {
    expect(tooltipCss).toMatch(/visibility: var\(--tooltip-visibility, visible\);/)
  })
})
