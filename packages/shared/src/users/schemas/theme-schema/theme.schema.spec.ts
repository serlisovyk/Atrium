import { describe, expect, test } from 'vitest'
import { themeSchema } from './theme.schema'

describe('themeSchema', () => {
  test.each(['system', 'light', 'dark'])('accepts the theme "%s"', (theme) => {
    expect(themeSchema.parse(theme)).toBe(theme)
  })

  test.each(['', 'Dark', 'auto', 'blue'])('rejects the theme "%s"', (theme) => {
    expect(themeSchema.safeParse(theme).success).toBe(false)
  })
})
