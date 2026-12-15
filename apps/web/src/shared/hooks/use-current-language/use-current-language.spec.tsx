import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { useCurrentLanguage } from './use-current-language'

describe('useCurrentLanguage', () => {
  test('is the language of the interface', () => {
    const { result } = renderHook(() => useCurrentLanguage())

    expect(result.current).toBe('uk')
  })

  test('follows a change of the language', async () => {
    const { result } = renderHook(() => useCurrentLanguage())

    await act(() => i18n.changeLanguage('en'))

    expect(result.current).toBe('en')
  })
})
