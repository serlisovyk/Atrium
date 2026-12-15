import { afterEach, describe, expect, test } from 'vitest'
import { DEFAULT_ACCESSIBILITY } from '../constants'
import { applyAccessibility } from './apply-accessibility'

const root = document.documentElement

afterEach(() => {
  root.removeAttribute('style')
  root.removeAttribute('data-contrast')
  root.removeAttribute('data-links')
  root.removeAttribute('data-motion')
})

describe('applyAccessibility', () => {
  test.each([
    ['large', '112%'],
    ['xlarge', '125%'],
  ] as const)('sets the text size %s as a font size of %s', (textSize, fontSize) => {
    applyAccessibility({ ...DEFAULT_ACCESSIBILITY, textSize })

    expect(root.style.fontSize).toBe(fontSize)
  })

  test('writes the three attributes', () => {
    applyAccessibility({
      textSize: 'standard',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    })

    expect(root).toHaveAttribute('data-contrast', 'more')
    expect(root).toHaveAttribute('data-links', 'underline')
    expect(root).toHaveAttribute('data-motion', 'reduce')
  })

  test('removes what the defaults do not need', () => {
    applyAccessibility({
      textSize: 'xlarge',
      highContrast: true,
      underlineLinks: true,
      reduceMotion: true,
    })

    applyAccessibility(DEFAULT_ACCESSIBILITY)

    expect(root.style.fontSize).toBe('')
    expect(root).not.toHaveAttribute('data-contrast')
    expect(root).not.toHaveAttribute('data-links')
    expect(root).not.toHaveAttribute('data-motion')
  })
})
