import { describe, expect, test } from 'vitest'
import { resetPasswordFormSchema } from './password-reset.schemas'

describe('resetPasswordFormSchema', () => {
  test('accepts a password with the same repeat', () => {
    const values = { password: 'new password', confirmPassword: 'new password' }

    expect(resetPasswordFormSchema.parse(values)).toEqual(values)
  })

  test('rejects a repeat that differs, at the repeat field', () => {
    const result = resetPasswordFormSchema.safeParse({
      password: 'new password',
      confirmPassword: 'other password',
    })

    expect(result.error?.issues.map(({ path }) => path.join('.'))).toEqual([
      'confirmPassword',
    ])
  })

  test('rejects a short password and a blank repeat', () => {
    const result = resetPasswordFormSchema.safeParse({
      password: 'short',
      confirmPassword: '',
    })

    const paths = result.error?.issues.map(({ path }) => path.join('.'))

    expect(paths).toContain('password')
    expect(paths).toContain('confirmPassword')
  })
})
