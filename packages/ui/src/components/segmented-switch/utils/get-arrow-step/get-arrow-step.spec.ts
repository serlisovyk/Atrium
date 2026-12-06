import { describe, expect, test } from 'vitest'
import { getArrowStep } from './get-arrow-step'

describe('getArrowStep', () => {
  test('steps forward on ArrowRight and ArrowDown', () => {
    expect(getArrowStep('ArrowRight')).toBe(1)
    expect(getArrowStep('ArrowDown')).toBe(1)
  })

  test('steps back on ArrowLeft and ArrowUp', () => {
    expect(getArrowStep('ArrowLeft')).toBe(-1)
    expect(getArrowStep('ArrowUp')).toBe(-1)
  })

  test('does not step on other keys', () => expect(getArrowStep('Tab')).toBe(0))
})
