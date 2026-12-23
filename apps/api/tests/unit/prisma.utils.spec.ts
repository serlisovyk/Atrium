import { describe, expect, test } from 'vitest'
import { Prisma } from '@common/prisma/generated/client'
import {
  isForeignKeyError,
  isNotFoundError,
  isUniqueConstraintError,
} from '@common/prisma/prisma.utils'

function requestError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('failed', {
    code,
    clientVersion: 'test',
  })
}

describe('isUniqueConstraintError', () => {
  test('recognizes a unique constraint violation', () => {
    expect(isUniqueConstraintError(requestError('P2002'))).toBe(true)
  })

  test('rejects another Prisma error', () => {
    expect(isUniqueConstraintError(requestError('P2025'))).toBe(false)
  })

  test('rejects a plain error and a value that is not an error', () => {
    expect(isUniqueConstraintError(new Error('P2002'))).toBe(false)
    expect(isUniqueConstraintError('P2002')).toBe(false)
  })
})

describe('isNotFoundError', () => {
  test('recognizes a record that does not exist', () => {
    expect(isNotFoundError(requestError('P2025'))).toBe(true)
  })

  test('rejects another Prisma error', () => {
    expect(isNotFoundError(requestError('P2002'))).toBe(false)
  })

  test('rejects a plain error and a value that is not an error', () => {
    expect(isNotFoundError(new Error('P2025'))).toBe(false)
    expect(isNotFoundError('P2025')).toBe(false)
  })
})

describe('isForeignKeyError', () => {
  test('recognizes a row that points to nothing', () => {
    expect(isForeignKeyError(requestError('P2003'))).toBe(true)
  })

  test('rejects another Prisma error and a plain error', () => {
    expect(isForeignKeyError(requestError('P2002'))).toBe(false)
    expect(isForeignKeyError(new Error('P2003'))).toBe(false)
  })
})
