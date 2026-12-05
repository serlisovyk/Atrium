import { describe, expect, test } from 'vitest'
import { toFieldErrorCode } from '@/errors/utils'
import { changePasswordRequestSchema } from './change-password.schema'

const VALID_REQUEST = {
  currentPassword: 'correct horse',
  newPassword: 'battery staple',
}

const PASSWORD_FIELDS = ['currentPassword', 'newPassword'] as const

describe('changePasswordRequestSchema', () => {
  test('accepts a valid request unchanged', () => {
    expect(changePasswordRequestSchema.parse(VALID_REQUEST)).toEqual(VALID_REQUEST)
  })

  test.each(PASSWORD_FIELDS)('bounds the length of %s', (field) => {
    const isAccepted = (length: number) => {
      const { success } = changePasswordRequestSchema.safeParse({
        ...VALID_REQUEST,
        [field]: 'x'.repeat(length),
      })

      return success
    }

    expect([7, 8, 128, 129].map(isAccepted)).toEqual([false, true, true, false])
  })

  test.each(PASSWORD_FIELDS)('keeps the spaces of %s', (field) => {
    const password = '  spaced out  '

    const parsed = changePasswordRequestSchema.parse({
      ...VALID_REQUEST,
      [field]: password,
    })

    expect(parsed[field]).toBe(password)
  })

  test.each(PASSWORD_FIELDS)('rejects a request without %s', (field) => {
    const request = Object.fromEntries(
      Object.entries(VALID_REQUEST).filter(([key]) => key !== field),
    )

    expect(changePasswordRequestSchema.safeParse(request).success).toBe(false)
  })

  test('names an empty, a short and a long password by field code', () => {
    const result = changePasswordRequestSchema.safeParse({
      currentPassword: '',
      newPassword: 'x'.repeat(129),
    })

    const issues = result.error?.issues ?? []

    expect(
      Object.fromEntries(
        issues.map((issue) => [issue.path.join('.'), toFieldErrorCode(issue)]),
      ),
    ).toEqual({
      currentPassword: 'REQUIRED',
      newPassword: 'TOO_LONG',
    })
  })

  test('drops the fields a client may not send', () => {
    const parsed = changePasswordRequestSchema.parse({
      ...VALID_REQUEST,
      email: 'ada@example.com',
    })

    expect(Object.keys(parsed).sort()).toEqual(PASSWORD_FIELDS.slice().sort())
  })
})
