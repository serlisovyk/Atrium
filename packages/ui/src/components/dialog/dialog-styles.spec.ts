import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const dialogCss = readFileSync(
  join(import.meta.dirname, 'dialog.module.css'),
  'utf8',
)

const RING_EXTENT = 'calc(var(--focus-ring-width) * 2)'

const RING_EXTENT_NEGATIVE = 'calc(var(--focus-ring-width) * -2)'

const readBodyRule = () => {
  const match = /^\.body \{([^}]*)\}/m.exec(dialogCss)

  if (!match?.[1]) {
    throw new Error('.body has no rule')
  }

  return match[1]
}

describe('dialog body styles', () => {
  test('keeps room for the focus ring inside the scroll container', () => {
    const rule = readBodyRule()

    expect(rule).toContain('overflow-y: auto')
    expect(rule).toContain(`padding: ${RING_EXTENT}`)
  })

  test('cancels the room with a negative margin so the layout is unchanged', () => {
    expect(readBodyRule()).toContain(`margin: ${RING_EXTENT_NEGATIVE}`)
  })
})
