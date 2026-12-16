import { expect, test } from 'vitest'
import { getNextValue } from './get-next-value'

test('getNextValue gives the next value and wraps at the end', () => {
  expect(getNextValue(['system', 'light', 'dark'], 'system')).toBe('light')
  expect(getNextValue(['system', 'light', 'dark'], 'dark')).toBe('system')
  expect(getNextValue(['uk', 'en'], 'uk')).toBe('en')
})

test('getNextValue starts from the first value for one that is not in the list', () => {
  expect(getNextValue(['uk', 'en'], 'pl')).toBe('uk')
})
