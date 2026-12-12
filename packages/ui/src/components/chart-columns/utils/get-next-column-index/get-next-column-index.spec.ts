import { describe, expect, test } from 'vitest'
import { getNextColumnIndex } from './get-next-column-index'

describe('getNextColumnIndex', () => {
  test('moves one column with the arrows', () => {
    expect(getNextColumnIndex('ArrowRight', 1, 4)).toBe(2)
    expect(getNextColumnIndex('ArrowLeft', 1, 4)).toBe(0)
  })

  test('stops at the first and the last column', () => {
    expect(getNextColumnIndex('ArrowLeft', 0, 4)).toBe(0)
    expect(getNextColumnIndex('ArrowRight', 3, 4)).toBe(3)
  })

  test('jumps to the ends with Home and End', () => {
    expect(getNextColumnIndex('Home', 2, 4)).toBe(0)
    expect(getNextColumnIndex('End', 1, 4)).toBe(3)
  })

  test('is null for any other key', () => {
    expect(getNextColumnIndex('Tab', 1, 4)).toBeNull()
  })
})
