import { describe, expect, test } from 'vitest'
import { getLabelStep } from './get-label-step'

describe('getLabelStep', () => {
  test('shows every label when they fit', () => {
    expect(getLabelStep(5, 500, 50)).toBe(1)
  })

  test('skips labels until the shown ones fit', () => {
    expect(getLabelStep(14, 280, 56)).toBe(3)
  })

  test('shows at least one label in a narrow chart', () => {
    expect(getLabelStep(14, 10, 56)).toBe(14)
  })

  test('is 1 without labels', () => {
    expect(getLabelStep(0, 280, 56)).toBe(1)
  })
})
