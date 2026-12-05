import { describe, expect, test } from 'vitest'
import { workspacesResponseSchema } from './workspaces-response.schema'

const WORKSPACE = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Team',
  slug: 'team',
  role: 'member',
  createdAt: '2026-12-05T10:00:00.000Z',
}

describe('workspacesResponseSchema', () => {
  test('accepts a list of workspaces', () => {
    const response = { workspaces: [WORKSPACE] }

    expect(workspacesResponseSchema.parse(response)).toEqual(response)
  })

  test('accepts an empty list', () => {
    expect(workspacesResponseSchema.parse({ workspaces: [] })).toEqual({
      workspaces: [],
    })
  })
})
