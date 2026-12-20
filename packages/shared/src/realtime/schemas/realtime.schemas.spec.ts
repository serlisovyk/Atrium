import { describe, expect, test } from 'vitest'
import {
  joinProjectRoomRequestSchema,
  joinWorkspaceRoomRequestSchema,
} from './realtime.schemas'

const ID = '0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2b'

describe('joinWorkspaceRoomRequestSchema', () => {
  test('accepts a workspace id', () => {
    expect(joinWorkspaceRoomRequestSchema.parse({ workspaceId: ID })).toEqual({
      workspaceId: ID,
    })
  })

  test.each([{}, { workspaceId: 'acme' }, { workspaceId: 42 }, null, 'text'])(
    'rejects %j',
    (payload) => {
      expect(joinWorkspaceRoomRequestSchema.safeParse(payload).success).toBe(false)
    },
  )
})

describe('joinProjectRoomRequestSchema', () => {
  test('accepts a project id', () => {
    expect(joinProjectRoomRequestSchema.parse({ projectId: ID })).toEqual({
      projectId: ID,
    })
  })

  test.each([{}, { projectId: 'ATR' }, { workspaceId: ID }, undefined])(
    'rejects %j',
    (payload) => {
      expect(joinProjectRoomRequestSchema.safeParse(payload).success).toBe(false)
    },
  )
})
