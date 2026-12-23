import { describe, expect, test } from 'vitest'
import { formatFileSize } from './format-file-size'

describe('formatFileSize', () => {
  test.each([
    [12, 'en', '12 byte'],
    [204_800, 'en', '200 kB'],
    [1_572_864, 'en', '1.5 MB'],
    [1_572_864, 'uk', '1,5 МБ'],
  ])('writes %i bytes in %s as %s', (bytes, language, text) => {
    expect(formatFileSize(bytes, language)).toBe(text)
  })
})
