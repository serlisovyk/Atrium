import { describe, expect, test } from 'vitest'
import { trashedTaskSchema, trashResponseSchema } from './task-trash.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const OTHER_ID = '0195d6c0-0000-7000-8000-000000000002'

const ITEM = {
  id: ID,
  number: 4,
  key: 'WEB-4',
  title: 'Fix the footer',
  deletedAt: '2026-12-15T10:00:00.000Z',
  purgeAt: '2027-01-14T10:00:00.000Z',
  deletedBy: { id: OTHER_ID, name: 'Anya', avatarUrl: null },
  subtaskCount: 2,
  parentKey: null,
  creatorId: OTHER_ID,
}

describe('trashedTaskSchema', () => {
  test('accepts a deleted task with who deleted it', () => {
    expect(trashedTaskSchema.parse(ITEM)).toEqual(ITEM)
  })

  test('accepts a person who has left as null', () => {
    expect(trashedTaskSchema.safeParse({ ...ITEM, deletedBy: null }).success).toBe(
      true,
    )
  })

  test('accepts a creator whose account is deleted as null', () => {
    expect(
      trashedTaskSchema.parse({ ...ITEM, creatorId: null }).creatorId,
    ).toBeNull()
  })

  test('accepts the key of the parent of a subtask', () => {
    expect(trashedTaskSchema.parse({ ...ITEM, parentKey: 'WEB-2' }).parentKey).toBe(
      'WEB-2',
    )
  })

  test.each([
    ['a missing parent key', { parentKey: undefined }],
    ['a missing creator', { creatorId: undefined }],
    ['a negative count of subtasks', { subtaskCount: -1 }],
    ['a deletion time that is not ISO', { deletedAt: 'yesterday' }],
    ['a missing purge time', { purgeAt: undefined }],
    ['a purge time that is not ISO', { purgeAt: 'in a month' }],
    ['a number of zero', { number: 0 }],
    ['a person without a name', { deletedBy: { id: OTHER_ID } }],
  ])('rejects %s', (_label, change) => {
    expect(trashedTaskSchema.safeParse({ ...ITEM, ...change }).success).toBe(false)
  })
})

describe('trashResponseSchema', () => {
  test('holds the list of tasks, empty included', () => {
    const meta = { total: 1, page: 1, pageSize: 50 }

    expect(trashResponseSchema.parse({ tasks: [ITEM], ...meta }).tasks).toHaveLength(
      1,
    )
    expect(trashResponseSchema.parse({ tasks: [], ...meta }).tasks).toEqual([])
  })

  test('rejects a body without the list', () => {
    expect(
      trashResponseSchema.safeParse({ total: 0, page: 1, pageSize: 50 }).success,
    ).toBe(false)
    expect(trashResponseSchema.safeParse({ tasks: [] }).success).toBe(false)
  })
})
