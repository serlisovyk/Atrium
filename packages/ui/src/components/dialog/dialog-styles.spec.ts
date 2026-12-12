import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const dialogCss = readFileSync(
  join(import.meta.dirname, 'dialog.module.css'),
  'utf8',
)

const tokensCss = readFileSync(
  join(import.meta.dirname, '../../styles/tokens.css'),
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

describe('dialog sizes', () => {
  test.each([
    ['narrow', '28rem'],
    ['medium', '36rem'],
    ['wide', '60rem'],
  ])('has a %s width token of %s', (size, width) => {
    expect(tokensCss).toContain(`--dialog-width-${size}: ${width};`)
  })

  test('takes the medium width unless a size says otherwise', () => {
    expect(dialogCss).toMatch(/^\.dialog \{[^}]*var\(--dialog-width-medium\)/m)
  })

  test.each(['narrow', 'wide'])(
    'sets the %s width on its data attribute',
    (size) => {
      expect(dialogCss).toContain(`&[data-size='${size}']`)
      expect(dialogCss).toContain(`var(--dialog-width-${size})`)
    },
  )

  test('gives the wide one the height of the window, the others none', () => {
    const wide = /&\[data-size='wide'\] \{([^}]*)\}/.exec(dialogCss)?.[1]

    expect(wide).toContain('block-size: calc(100dvh - var(--space-8))')
    expect(dialogCss.match(/block-size:/g)).toHaveLength(1)
  })
})
