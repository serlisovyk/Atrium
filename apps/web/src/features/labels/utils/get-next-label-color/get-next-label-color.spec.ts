import { describe, expect, test } from 'vitest'
import { getNextLabelColor } from './get-next-label-color'

describe('getNextLabelColor', () => {
  test.each([
    [0, 'gray'],
    [1, 'blue'],
    [3, 'yellow'],
    [7, 'pink'],
  ])('takes the colour at the place of the label count %i', (count, color) => {
    expect(getNextLabelColor(count)).toBe(color)
  })

  test('starts the palette again after the last colour', () => {
    expect(getNextLabelColor(8)).toBe('gray')
    expect(getNextLabelColor(19)).toBe('yellow')
  })
})
