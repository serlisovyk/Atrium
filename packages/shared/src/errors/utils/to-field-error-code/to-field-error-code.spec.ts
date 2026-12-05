import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import { loginRequestSchema, registerRequestSchema } from '@/auth/schemas'
import { toFieldErrorCode } from './to-field-error-code'

const VALID_REGISTRATION = {
  email: 'ada@example.com',
  name: 'Ada',
  password: 'correct horse',
}

function readCodes(schema: z.ZodType, input: unknown) {
  const result = schema.safeParse(input)

  if (result.success) return {}

  return Object.fromEntries(
    result.error.issues.map((issue) => [
      issue.path.join('.'),
      toFieldErrorCode(issue),
    ]),
  )
}

describe('toFieldErrorCode', () => {
  test('names a missing field REQUIRED', () => {
    expect(readCodes(registerRequestSchema, {})).toEqual({
      email: 'REQUIRED',
      name: 'REQUIRED',
      password: 'REQUIRED',
    })
  })

  test('names an empty required string REQUIRED', () => {
    expect(
      readCodes(loginRequestSchema, { email: 'ada@example.com', password: '' }),
    ).toEqual({
      password: 'REQUIRED',
    })
    expect(
      readCodes(registerRequestSchema, { ...VALID_REGISTRATION, name: '   ' }),
    ).toEqual({
      name: 'REQUIRED',
    })
  })

  test('names an empty email REQUIRED', () => {
    expect(readCodes(loginRequestSchema, { email: '', password: 'x' })).toEqual({
      email: 'REQUIRED',
    })
    expect(readCodes(loginRequestSchema, { email: '   ', password: 'x' })).toEqual({
      email: 'REQUIRED',
    })
  })

  test('names an empty password REQUIRED even when its minimum is higher', () => {
    expect(
      readCodes(registerRequestSchema, { ...VALID_REGISTRATION, password: '' }),
    ).toEqual({
      password: 'REQUIRED',
    })
  })

  test('names a string below its minimum TOO_SHORT', () => {
    expect(
      readCodes(registerRequestSchema, { ...VALID_REGISTRATION, password: 'short' }),
    ).toEqual({
      password: 'TOO_SHORT',
    })
  })

  test('names a string above its maximum TOO_LONG', () => {
    expect(
      readCodes(registerRequestSchema, {
        ...VALID_REGISTRATION,
        name: 'a'.repeat(101),
      }),
    ).toEqual({ name: 'TOO_LONG' })
    expect(
      readCodes(registerRequestSchema, {
        ...VALID_REGISTRATION,
        email: `${'a'.repeat(250)}@b.co`,
      }),
    ).toEqual({ email: 'TOO_LONG' })
  })

  test('names a malformed email INVALID_EMAIL', () => {
    expect(readCodes(loginRequestSchema, { email: 'ada', password: 'x' })).toEqual({
      email: 'INVALID_EMAIL',
    })
  })

  test('names any other failed rule INVALID', () => {
    const schema = z.object({ id: z.uuid(), word: z.string().startsWith('a') })

    expect(readCodes(schema, { id: 'nope', word: 'b' })).toEqual({
      id: 'INVALID',
      word: 'INVALID',
    })
  })

  test('counts a minimum other than 1 or a non-string origin as TOO_SHORT', () => {
    const schema = z.object({
      tags: z.array(z.string()).min(1),
      age: z.number().min(18),
    })

    expect(readCodes(schema, { tags: [], age: 3 })).toEqual({
      tags: 'TOO_SHORT',
      age: 'TOO_SHORT',
    })
  })

  test('accepts the raw issue zod hands to an error function', () => {
    const result = registerRequestSchema.safeParse(
      { email: 'ada', name: 'Ada', password: 'x' },
      { error: (issue) => toFieldErrorCode(issue) },
    )

    expect(result.error?.issues.map(({ message }) => message)).toEqual([
      'INVALID_EMAIL',
      'TOO_SHORT',
    ])
  })

  test('names a failed refinement MISMATCH', () => {
    const schema = z
      .object({ a: z.string(), b: z.string() })
      .refine(({ a, b }) => a === b, { path: ['b'] })

    expect(readCodes(schema, { a: 'x', b: 'y' })).toEqual({ b: 'MISMATCH' })
  })
  test('names any other issue INVALID', () => {
    const schema = z.object({ language: z.enum(['uk', 'en']) })

    expect(readCodes(schema, { language: 'fr' })).toEqual({ language: 'INVALID' })
  })
})
