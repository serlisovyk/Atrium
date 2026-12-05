import { describe, expect, test } from 'vitest'
import { loginSearchSchema } from './login-search.schema'

describe('loginSearchSchema', () => {
  test('keeps a string redirect', () => {
    expect(loginSearchSchema.parse({ redirect: '/tasks' })).toEqual({
      redirect: '/tasks',
    })
  })

  test('accepts a missing redirect', () => {
    expect(loginSearchSchema.parse({})).toEqual({})
  })

  test('drops a redirect that is not a string', () => {
    expect(loginSearchSchema.parse({ redirect: 5 })).toEqual({})
  })
})
