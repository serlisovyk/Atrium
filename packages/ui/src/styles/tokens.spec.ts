import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, test } from 'vitest'

const tokensCss = readFileSync(join(import.meta.dirname, 'tokens.css'), 'utf8')

const SURFACES = ['surface', 'surface-raised', 'surface-sunken']
const TEXT_ROLES = ['text', 'text-muted', 'accent-text', 'success', 'danger']
const BOUNDARY_ROLES = ['border', 'focus-ring']
const STATUS_ROLES = [
  'gray',
  'blue',
  'green',
  'yellow',
  'orange',
  'red',
  'purple',
  'pink',
].map((color) => `status-${color}`)
const CHART_ROLES = ['chart-primary', 'chart-secondary']
const SCHEMES = ['light', 'dark'] as const

const readToken = (name: string, scheme: (typeof SCHEMES)[number]) => {
  const pattern = new RegExp(`--color-${name}: *light-dark[(] *([^,]+), *([^)]+)[)]`)
  const match = pattern.exec(tokensCss)
  const plain = new RegExp(`--color-${name}: *(#[0-9a-f]+);`, 'i').exec(
    tokensCss,
  )?.[1]
  const value = plain ?? match?.[scheme === 'light' ? 1 : 2]

  if (!value) {
    throw new Error(`--color-${name} has no light-dark() value`)
  }

  return value.trim().toLowerCase()
}

const readChipRole = (property: 'color' | 'background-color') => {
  const chipCss = readFileSync(
    join(import.meta.dirname, '../components/label-chip/label-chip.module.css'),
    'utf8',
  )
  const rule = /\.chip *{([^}]*)}/.exec(chipCss)?.[1] ?? ''
  const pattern = new RegExp(`(?:^|[\\s;])${property}: *var[(]--color-([a-z-]+)[)]`)
  const role = pattern.exec(rule)?.[1]

  if (!role) {
    throw new Error(`the chip has no ${property} token`)
  }

  return role
}

const toChannel = (hex: string, index: number) => {
  const value = parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255

  if (value <= 0.04045) {
    return value / 12.92
  }

  return ((value + 0.055) / 1.055) ** 2.4
}

const toLuminance = (hex: string) => {
  const full =
    hex.length === 4
      ? `#${hex.slice(1).replace(/./g, (digit) => digit + digit)}`
      : hex
  const [red = 0, green = 0, blue = 0] = [0, 1, 2].map((index) =>
    toChannel(full, index),
  )

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

const contrast = (first: string, second: string) => {
  const lighter = Math.max(toLuminance(first), toLuminance(second))
  const darker = Math.min(toLuminance(first), toLuminance(second))

  return (lighter + 0.05) / (darker + 0.05)
}

describe('tokens.css', () => {
  describe.each(SCHEMES)('%s scheme', (scheme) => {
    test.each(TEXT_ROLES)('%s is readable (4.5:1) on every surface', (role) => {
      for (const surface of SURFACES) {
        expect(
          contrast(readToken(role, scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(4.5)
      }
    })

    test.each(BOUNDARY_ROLES)('%s is visible (3:1) on every surface', (role) => {
      for (const surface of SURFACES) {
        expect(
          contrast(readToken(role, scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(3)
      }
    })

    test.each(STATUS_ROLES)('%s is visible (3:1) on every surface', (role) => {
      for (const surface of SURFACES) {
        expect(
          contrast(readToken(role, scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(3)
      }
    })

    test.each(CHART_ROLES)('%s is visible (3:1) on every surface', (role) => {
      for (const surface of SURFACES) {
        expect(
          contrast(readToken(role, scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(3)
      }
    })

    test('accent text is readable on the soft accent tint', () => {
      const ratio = contrast(
        readToken('accent-text', scheme),
        readToken('accent-soft', scheme),
      )

      expect(ratio).toBeGreaterThanOrEqual(4.5)
    })

    test('danger text is readable on the soft danger tint', () => {
      const ratio = contrast(
        readToken('danger', scheme),
        readToken('danger-soft', scheme),
      )

      expect(ratio).toBeGreaterThanOrEqual(4.5)
    })

    test('text is readable on the highlight', () => {
      const ratio = contrast(
        readToken('text', scheme),
        readToken('highlight', scheme),
      )

      expect(ratio).toBeGreaterThanOrEqual(4.5)
    })

    test('the label chip text is readable on the chip background', () => {
      const textRole = readChipRole('color')
      const backgroundRole = readChipRole('background-color')

      const ratio = contrast(
        readToken(textRole, scheme),
        readToken(backgroundRole, scheme),
      )

      expect(ratio).toBeGreaterThanOrEqual(4.5)
    })

    test.each(['primary', 'primary-hover'])(
      'white text is readable on the %s fill',
      (fill) => {
        const ratio = contrast(
          readToken('on-primary', scheme),
          readToken(fill, scheme),
        )

        expect(ratio).toBeGreaterThanOrEqual(4.5)
      },
    )
  })

  test('the palette is black, white and orange', () => {
    expect(readToken('surface', 'light')).toBe('#e8e8e5')
    expect(readToken('surface-raised', 'light')).toBe('#fff')
    expect(readToken('accent', 'light')).toBe('#ff6b1a')
    expect(readToken('surface', 'dark')).toBe('#000')
    expect(readToken('surface-raised', 'dark')).toBe('#121212')
    expect(readToken('accent', 'dark')).toBe('#ff7a1f')
  })

  test('the first avatar keeps its teal values', () => {
    expect(readToken('avatar-1', 'light')).toBe('#d9f2ec')
    expect(readToken('avatar-1-text', 'light')).toBe('#0b5a53')
    expect(readToken('avatar-1', 'dark')).toBe('#103b35')
    expect(readToken('avatar-1-text', 'dark')).toBe('#86ebdc')
  })
})

describe('higher contrast palette', () => {
  const MORE_TEXT_ROLES = ['text', 'text-muted', 'accent-text', 'success', 'danger']
  const MORE_BOUNDARY_ROLES = ['border', 'focus-ring']
  const readMore = (role: string, scheme: (typeof SCHEMES)[number]) =>
    readToken(`${role}-more`, scheme)
  const declaredRoles = [
    ...tokensCss.matchAll(/--color-([a-z-]+)-more: *(?:light-dark|#)/g),
  ].map((match) => match[1])
  const readMapped = (block: string | undefined) =>
    [
      ...(block ?? '').matchAll(/--color-([a-z-]+): *var[(]--color-\1-more[)];/g),
    ].map((match) => match[1])
  const osBlock = /@media [(]prefers-contrast: *more[)] *{([^}]*)}/.exec(
    tokensCss,
  )?.[1]
  const attributeBlock = /:root\[data-contrast='more'\] *{([^}]*)}/.exec(
    tokensCss,
  )?.[1]

  test('the OS setting and the attribute map the same roles to one set of values', () => {
    expect(declaredRoles.length).toBeGreaterThan(0)
    expect(readMapped(osBlock)).toEqual(declaredRoles)
    expect(readMapped(attributeBlock)).toEqual(declaredRoles)
  })

  describe.each(SCHEMES)('%s scheme', (scheme) => {
    test.each(MORE_TEXT_ROLES)('%s is readable (7:1) on every surface', (role) => {
      for (const surface of SURFACES) {
        expect(
          contrast(readMore(role, scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(7)
      }
    })

    test.each(MORE_BOUNDARY_ROLES)(
      '%s is visible (4.5:1) on every surface',
      (role) => {
        for (const surface of SURFACES) {
          expect(
            contrast(readMore(role, scheme), readToken(surface, scheme)),
          ).toBeGreaterThanOrEqual(4.5)
        }
      },
    )

    test('the subtle border is visible (3:1) on every surface', () => {
      for (const surface of SURFACES) {
        expect(
          contrast(readMore('border-subtle', scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(3)
      }
    })

    test('the accent is visible (4.5:1) on every surface', () => {
      for (const surface of SURFACES) {
        expect(
          contrast(readMore('accent', scheme), readToken(surface, scheme)),
        ).toBeGreaterThanOrEqual(4.5)
      }
    })

    test('text is 7:1 on the soft tints and the highlight', () => {
      expect(
        contrast(readMore('accent-text', scheme), readToken('accent-soft', scheme)),
      ).toBeGreaterThanOrEqual(7)
      expect(
        contrast(readMore('danger', scheme), readToken('danger-soft', scheme)),
      ).toBeGreaterThanOrEqual(7)
      expect(
        contrast(readMore('text', scheme), readToken('highlight', scheme)),
      ).toBeGreaterThanOrEqual(7)
    })

    test.each(['primary', 'primary-hover'])(
      'white text is 7:1 on the %s fill',
      (fill) => {
        expect(
          contrast(readToken('on-primary', scheme), readMore(fill, scheme)),
        ).toBeGreaterThanOrEqual(7)
      },
    )
  })
})
