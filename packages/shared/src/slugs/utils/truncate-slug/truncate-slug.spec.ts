import { describe, expect, test } from 'vitest'
import { truncateSlug } from './truncate-slug'

describe('truncateSlug', () => {
  test('keeps a slug that fits', () => {
    expect(truncateSlug('my-team', 10)).toBe('my-team')
  })

  test('cuts a slug to the length', () => {
    expect(truncateSlug('abcdef', 4)).toBe('abcd')
  })

  test('drops the hyphen a cut leaves at the end', () => {
    expect(truncateSlug('abc-def', 4)).toBe('abc')
  })

  test('drops several hyphens at the end', () => {
    expect(truncateSlug('abc--def', 5)).toBe('abc')
  })
})
