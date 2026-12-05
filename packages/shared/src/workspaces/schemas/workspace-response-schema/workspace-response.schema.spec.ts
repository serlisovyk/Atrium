import { describe, expect, test } from 'vitest'
import { workspaceResponseSchema } from './workspace-response.schema'

const WORKSPACE = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Team',
  slug: 'team',
  role: 'owner',
  createdAt: '2026-12-05T10:00:00.000Z',
}

describe('workspaceResponseSchema', () => {
  test('accepts the created workspace', () => {
    const response = { workspace: WORKSPACE }

    expect(workspaceResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects an answer without the workspace', () => {
    expect(workspaceResponseSchema.safeParse({}).success).toBe(false)
  })
})
