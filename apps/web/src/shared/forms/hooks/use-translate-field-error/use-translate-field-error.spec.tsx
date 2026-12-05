import { act, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { i18n } from '@shared/i18n'
import { useTranslateFieldError } from './use-translate-field-error'

describe('useTranslateFieldError', () => {
  test('translates a field error code into the current language', async () => {
    const { result } = renderHook(() => useTranslateFieldError())

    expect(result.current('EMAIL_TAKEN')).toBe('Ця пошта вже зареєстрована')

    await act(() => i18n.changeLanguage('en'))

    expect(result.current('EMAIL_TAKEN')).toBe('This email is already registered')
  })

  test('has no text when there is no error', () => {
    const { result } = renderHook(() => useTranslateFieldError())

    expect(result.current(undefined)).toBeUndefined()
  })

  test('falls back to the text of INVALID for a message that is not a code', () => {
    const { result } = renderHook(() => useTranslateFieldError())

    expect(result.current('Invalid email address')).toBe('Некоректне значення')
  })
})
