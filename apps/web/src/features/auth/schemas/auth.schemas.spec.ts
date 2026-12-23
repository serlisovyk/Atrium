import { describe, expect, test } from 'vitest'
import { loginSearchSchema } from './auth.schemas'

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

  test('keeps the reset mark', () => {
    expect(loginSearchSchema.parse({ reset: true })).toEqual({ reset: true })
  })

  test('keeps the mark of a deleted account, only when true', () => {
    expect(loginSearchSchema.parse({ deleted: true })).toEqual({ deleted: true })
    expect(loginSearchSchema.parse({ deleted: 'yes' })).toEqual({})
  })

  test('drops a reset mark that is not true', () => {
    expect(loginSearchSchema.parse({ reset: 'yes' })).toEqual({})
    expect(loginSearchSchema.parse({ reset: false })).toEqual({})
  })
})
