import { describe, expect, test } from 'vitest'
import { pickAccessibility } from './pick-accessibility'

describe('pickAccessibility', () => {
  test('keeps the four accessibility settings and nothing else', () => {
    const source = {
      id: 'id',
      email: 'ada@example.com',
      name: 'Ada',
      textSize: 'large',
      highContrast: true,
      underlineLinks: false,
      reduceMotion: true,
    } as const

    const picked = pickAccessibility(source)

    expect(picked).toEqual({
      textSize: 'large',
      highContrast: true,
      underlineLinks: false,
      reduceMotion: true,
    })
  })
})
