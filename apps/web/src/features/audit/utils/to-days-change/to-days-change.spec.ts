import { describe, expect, test } from 'vitest'
import { toDaysChange } from './to-days-change'

describe('toDaysChange', () => {
  test('sets one day and keeps the other', () => {
    expect(toDaysChange({ to: '2026-12-13' }, 'from', '2026-12-01')).toEqual({
      from: '2026-12-01',
      to: '2026-12-13',
    })
    expect(toDaysChange({ from: '2026-12-01' }, 'to', '2026-12-13')).toEqual({
      from: '2026-12-01',
      to: '2026-12-13',
    })
  })

  test('sets a day when the other one is empty', () => {
    expect(toDaysChange({}, 'to', '2026-12-13')).toEqual({
      from: undefined,
      to: '2026-12-13',
    })
  })

  test('clears a day with an empty value', () => {
    expect(
      toDaysChange({ from: '2026-12-01', to: '2026-12-13' }, 'from', ''),
    ).toEqual({ from: undefined, to: '2026-12-13' })
  })

  test('accepts both ends on one day', () => {
    expect(toDaysChange({ from: '2026-12-13' }, 'to', '2026-12-13')).toEqual({
      from: '2026-12-13',
      to: '2026-12-13',
    })
  })

  test('moves the end to the start picked after it', () => {
    expect(
      toDaysChange({ from: '2026-12-01', to: '2026-12-05' }, 'from', '2026-12-08'),
    ).toEqual({ from: '2026-12-08', to: '2026-12-08' })
  })

  test('moves the start to the end picked before it', () => {
    expect(
      toDaysChange({ from: '2026-12-05', to: '2026-12-08' }, 'to', '2026-12-03'),
    ).toEqual({ from: '2026-12-03', to: '2026-12-03' })
  })
})
