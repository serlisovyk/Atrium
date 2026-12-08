import { describe, expect, test } from 'vitest'
import { boardResponseSchema } from './board.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const STATUS = { id: ID, name: 'To do', color: 'gray', category: 'unstarted' }

describe('boardResponseSchema', () => {
  test('holds the statuses and the tasks', () => {
    expect(boardResponseSchema.parse({ statuses: [STATUS], tasks: [] })).toEqual({
      statuses: [STATUS],
      tasks: [],
    })
  })

  test.each([
    ['no statuses', { tasks: [] }],
    ['no tasks', { statuses: [STATUS] }],
  ])('rejects %s', (_label, body) => {
    expect(boardResponseSchema.safeParse(body).success).toBe(false)
  })
})
