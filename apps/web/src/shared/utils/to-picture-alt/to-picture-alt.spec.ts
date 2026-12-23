import { describe, expect, test } from 'vitest'
import { toPictureAlt } from './to-picture-alt'

describe('toPictureAlt', () => {
  test('keeps a plain file name', () => {
    expect(toPictureAlt('Знімок екрана (1).png')).toBe('Знімок екрана (1).png')
  })

  test('replaces what would break the markdown with spaces', () => {
    expect(toPictureAlt('a[1]\\b\n`c`<d>.png')).toBe('a 1 b c d .png')
  })

  test('is empty when nothing is left', () => {
    expect(toPictureAlt('[]')).toBe('')
  })
})
