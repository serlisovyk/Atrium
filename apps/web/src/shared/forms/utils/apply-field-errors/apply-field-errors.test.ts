import { act, renderHook } from '@testing-library/react'
import { useForm } from 'react-hook-form'
import { describe, expect, test } from 'vitest'
import { applyFieldErrors } from './apply-field-errors'

interface Values {
  email: string
  password: string
}

const FIELDS = ['email', 'password'] as const

function renderForm() {
  return renderHook(() => {
    const { setError, formState } = useForm<Values>()

    return { setError, errors: formState.errors }
  })
}

describe('applyFieldErrors', () => {
  test('sets the code of each field of the form as a server error', () => {
    const { result } = renderForm()

    let hasApplied = false

    act(() => {
      hasApplied = applyFieldErrors(result.current.setError, FIELDS, {
        email: 'EMAIL_TAKEN',
        password: 'TOO_SHORT',
      })
    })

    expect(hasApplied).toBe(true)
    expect(result.current.errors.email).toMatchObject({
      type: 'server',
      message: 'EMAIL_TAKEN',
    })
    expect(result.current.errors.password?.message).toBe('TOO_SHORT')
  })

  test('skips a field the form does not have', () => {
    const { result } = renderForm()

    let hasApplied = true

    act(() => {
      hasApplied = applyFieldErrors(result.current.setError, FIELDS, {
        unknown: 'REQUIRED',
      })
    })

    expect(hasApplied).toBe(false)
    expect(result.current.errors).toEqual({})
  })
})
