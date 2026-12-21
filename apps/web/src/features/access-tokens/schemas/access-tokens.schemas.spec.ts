import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { ACCESS_TOKEN_SCOPE } from '@atrium/shared'
import { ACCESS_TOKEN_EXPIRY } from '../constants'
import type { AccessTokenFormValues } from '../types'
import { accessTokenFormSchema } from './access-tokens.schemas'

const VALUES: AccessTokenFormValues = {
  name: 'Claude Desktop',
  scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ],
  expiry: ACCESS_TOKEN_EXPIRY.NONE,
  expiresOn: '',
}

function firstIssue(values: Partial<AccessTokenFormValues>) {
  const result = accessTokenFormSchema.safeParse({ ...VALUES, ...values })

  if (result.success) return undefined

  const [issue] = result.error.issues

  return { path: issue?.path, message: issue?.message }
}

describe('accessTokenFormSchema', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 21, 12))
  })

  afterEach(() => vi.useRealTimers())

  test('accepts a named token with a scope and no term', () => {
    expect(accessTokenFormSchema.safeParse(VALUES).success).toBe(true)
  })

  test('trims the name', () => {
    const result = accessTokenFormSchema.parse({ ...VALUES, name: '  Claude  ' })

    expect(result.name).toBe('Claude')
  })

  test('requires a name', () => {
    expect(firstIssue({ name: '  ' })?.path).toEqual(['name'])
  })

  test('requires at least one scope, with the required code', () => {
    expect(firstIssue({ scopes: [] })).toEqual({
      path: ['scopes'],
      message: 'REQUIRED',
    })
  })

  test('rejects an unknown scope', () => {
    const result = accessTokenFormSchema.safeParse({
      ...VALUES,
      scopes: ['tasks:admin'],
    })

    expect(result.success).toBe(false)
  })

  test('requires a date for the custom term', () => {
    expect(
      firstIssue({ expiry: ACCESS_TOKEN_EXPIRY.CUSTOM, expiresOn: '' }),
    ).toEqual({ path: ['expiresOn'], message: 'REQUIRED' })
  })

  test('rejects a custom date before today', () => {
    expect(
      firstIssue({ expiry: ACCESS_TOKEN_EXPIRY.CUSTOM, expiresOn: '2026-12-20' }),
    ).toEqual({ path: ['expiresOn'], message: 'INVALID' })
  })

  test.each(['2026-12-21', '2027-06-01'])(
    'accepts the custom date %s',
    (expiresOn) => {
      expect(
        firstIssue({ expiry: ACCESS_TOKEN_EXPIRY.CUSTOM, expiresOn }),
      ).toBeUndefined()
    },
  )

  test('ignores a stale date while the term is not custom', () => {
    expect(
      firstIssue({ expiry: ACCESS_TOKEN_EXPIRY.DAYS_30, expiresOn: '2020-01-01' }),
    ).toBeUndefined()
  })
})
