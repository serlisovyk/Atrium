import { describe, expect, test } from 'vitest'
import { workspaceSchema } from './workspace.schema'

const WORKSPACE = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Мій простір',
  slug: 'mii-prostir',
  role: 'owner',
  createdAt: '2026-12-05T10:00:00.000Z',
}

describe('workspaceSchema', () => {
  test('accepts a workspace with the role of the caller', () => {
    expect(workspaceSchema.parse(WORKSPACE)).toEqual(WORKSPACE)
  })

  test.each(['owner', 'admin', 'member', 'guest'])('accepts the role %s', (role) => {
    expect(workspaceSchema.safeParse({ ...WORKSPACE, role }).success).toBe(true)
  })

  test('rejects an unknown role', () => {
    expect(workspaceSchema.safeParse({ ...WORKSPACE, role: 'root' }).success).toBe(
      false,
    )
  })

  test('rejects a date that is not ISO 8601', () => {
    const workspace = { ...WORKSPACE, createdAt: 'yesterday' }

    expect(workspaceSchema.safeParse(workspace).success).toBe(false)
  })
})
