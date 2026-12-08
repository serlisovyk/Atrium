import { renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { RowMotionOptions } from '../types'
import { useRowMotion } from './use-row-motion'

function render(initialProps: RowMotionOptions) {
  const { result, rerender } = renderHook(useRowMotion, { initialProps })

  return { getRowMotion: (id: string) => result.current.getRowMotion(id), rerender }
}

describe('useRowMotion', () => {
  test('gives nothing while the rows are loading', () => {
    const { getRowMotion } = render({ ids: undefined })

    expect(getRowMotion('a')).toBeUndefined()
  })

  test('lets the rows of the first load enter', () => {
    const { getRowMotion } = render({ ids: ['a', 'b'] })

    expect(getRowMotion('a')).toBe('enter')
    expect(getRowMotion('b')).toBe('enter')
  })

  test('takes the rows that arrive after the loading as the first load', () => {
    const { getRowMotion, rerender } = render({ ids: undefined })

    rerender({ ids: ['a', 'b'] })

    expect(getRowMotion('a')).toBe('enter')
  })

  test('marks a row that was not in the first load as new', () => {
    const { getRowMotion, rerender } = render({ ids: ['a', 'b'] })

    rerender({ ids: ['c', 'a', 'b'] })

    expect(getRowMotion('c')).toBe('new')
    expect(getRowMotion('a')).toBe('enter')
    expect(getRowMotion('b')).toBe('enter')
  })

  test('keeps a new row marked and marks the next one too', () => {
    const { getRowMotion, rerender } = render({ ids: ['a'] })

    rerender({ ids: ['b', 'a'] })
    rerender({ ids: ['c', 'b', 'a'] })

    expect(getRowMotion('b')).toBe('new')
    expect(getRowMotion('c')).toBe('new')
  })

  test('marks every row new when the list was empty at first', () => {
    const { getRowMotion, rerender } = render({ ids: [] })

    rerender({ ids: ['a'] })

    expect(getRowMotion('a')).toBe('new')
  })

  test('changes nothing when a row is removed', () => {
    const { getRowMotion, rerender } = render({ ids: ['a', 'b'] })

    rerender({ ids: ['b'] })

    expect(getRowMotion('b')).toBe('enter')
  })

  describe('a scope change', () => {
    test('shows the rows of the new scope without motion once they arrive', () => {
      const { getRowMotion, rerender } = render({ ids: ['a', 'b'], scope: '1' })

      rerender({ ids: ['a', 'b'], scope: '2' })
      rerender({ ids: ['c', 'd'], scope: '2' })

      expect(getRowMotion('c')).toBeUndefined()
      expect(getRowMotion('d')).toBeUndefined()
    })

    test('does not bring the stagger back when the first scope returns', () => {
      const { getRowMotion, rerender } = render({ ids: ['a', 'b'], scope: '1' })

      rerender({ ids: ['c', 'd'], scope: '2' })
      rerender({ ids: ['a', 'b'], scope: '1' })

      expect(getRowMotion('a')).toBeUndefined()
    })

    test('does not mark rows that are already there, from the cache', () => {
      const { getRowMotion, rerender } = render({ ids: ['a'], scope: '1' })

      rerender({ ids: ['c'], scope: '2' })

      expect(getRowMotion('c')).toBeUndefined()
    })

    test('rebases on a smaller set of the same rows', () => {
      const { getRowMotion, rerender } = render({ ids: ['a', 'b'], scope: '' })

      rerender({ ids: ['a', 'b'], scope: 'x' })
      rerender({ ids: ['a'], scope: 'x' })
      rerender({ ids: ['z', 'a'], scope: 'x' })

      expect(getRowMotion('z')).toBe('new')
    })

    test('marks a row that arrives after the new scope settled as new', () => {
      const { getRowMotion, rerender } = render({ ids: ['a'], scope: '1' })

      rerender({ ids: ['c', 'd'], scope: '2' })
      rerender({ ids: ['e', 'c', 'd'], scope: '2' })

      expect(getRowMotion('e')).toBe('new')
      expect(getRowMotion('c')).toBeUndefined()
    })
  })
})
