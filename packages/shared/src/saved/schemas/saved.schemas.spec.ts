import { describe, expect, test } from 'vitest'
import {
  savedItemSchema,
  savedProjectParamsSchema,
  savedQuerySchema,
  savedResponseSchema,
  savedTaskParamsSchema,
} from './saved.schemas'

const ID = '0195d6c0-0000-7000-8000-000000000001'

const WORKSPACE = { id: ID, slug: 'team', name: 'Team' }

const PROJECT = { id: ID, key: 'WEB', name: 'Website' }

const TASK_ITEM = {
  id: ID,
  kind: 'task',
  createdAt: '2026-12-16T10:00:00.000Z',
  task: {
    id: ID,
    number: 12,
    key: 'WEB-12',
    title: 'Fix the login',
    project: PROJECT,
  },
  workspace: WORKSPACE,
}

const PROJECT_ITEM = {
  id: ID,
  kind: 'project',
  createdAt: '2026-12-16T10:00:00.000Z',
  project: PROJECT,
  workspace: WORKSPACE,
}

describe('savedQuerySchema', () => {
  test.each([{}, { kind: 'task' }, { kind: 'project' }])('accepts %j', (query) => {
    expect(savedQuerySchema.parse(query)).toEqual({
      page: 1,
      pageSize: 50,
      ...query,
    })
  })

  test('cuts pages', () => {
    expect(savedQuerySchema.parse({ page: '2', pageSize: '100' })).toEqual({
      page: 2,
      pageSize: 100,
    })
  })

  test.each([[{ page: '0' }], [{ pageSize: '101' }]])('rejects %j', (query) => {
    expect(savedQuerySchema.safeParse(query).success).toBe(false)
  })

  test.each(['tasks', '', 'document'])('rejects the kind %j', (kind) => {
    expect(savedQuerySchema.safeParse({ kind }).success).toBe(false)
  })
})

describe('savedTaskParamsSchema and savedProjectParamsSchema', () => {
  test('accept a uuid', () => {
    expect(savedTaskParamsSchema.parse({ taskId: ID })).toEqual({ taskId: ID })
    expect(savedProjectParamsSchema.parse({ projectId: ID })).toEqual({
      projectId: ID,
    })
  })

  test('reject what is not a uuid', () => {
    expect(savedTaskParamsSchema.safeParse({ taskId: 'WEB-12' }).success).toBe(false)
    expect(savedProjectParamsSchema.safeParse({ projectId: 'WEB' }).success).toBe(
      false,
    )
  })
})

describe('savedItemSchema', () => {
  test('accepts a task item and a project item', () => {
    expect(savedItemSchema.parse(TASK_ITEM)).toEqual(TASK_ITEM)
    expect(savedItemSchema.parse(PROJECT_ITEM)).toEqual(PROJECT_ITEM)
  })

  test('rejects a task item without its task and a project item with a task', () => {
    expect(
      savedItemSchema.safeParse({ ...TASK_ITEM, task: undefined }).success,
    ).toBe(false)
    expect(
      savedItemSchema.safeParse({ ...PROJECT_ITEM, project: undefined }).success,
    ).toBe(false)
  })

  test('rejects an unknown kind', () => {
    expect(
      savedItemSchema.safeParse({ ...TASK_ITEM, kind: 'document' }).success,
    ).toBe(false)
  })
})

describe('savedResponseSchema', () => {
  test('accepts a list and an empty list', () => {
    const items = [TASK_ITEM, PROJECT_ITEM]

    const meta = { total: 2, page: 1, pageSize: 50 }

    expect(savedResponseSchema.parse({ items, ...meta })).toEqual({ items, ...meta })
    expect(savedResponseSchema.parse({ items: [], ...meta }).items).toEqual([])
  })

  test('rejects an answer without the numbers of the page', () => {
    expect(savedResponseSchema.safeParse({ items: [] }).success).toBe(false)
  })
})
