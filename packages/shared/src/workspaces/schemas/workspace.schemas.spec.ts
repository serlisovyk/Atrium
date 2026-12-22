import { describe, expect, test } from 'vitest'
import {
  createWorkspaceRequestSchema,
  deleteWorkspaceRequestSchema,
  transferWorkspaceRequestSchema,
  updateWorkspaceRequestSchema,
  workspaceParamsSchema,
  workspaceResponseSchema,
  workspaceSchema,
  workspacesResponseSchema,
} from './workspace.schemas'

const WORKSPACE = {
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Мій простір',
  slug: 'mii-prostir',
  role: 'owner',
  iconUrl: null,
  createdAt: '2026-12-05T10:00:00.000Z',
}

describe('workspaceSchema', () => {
  test('accepts a workspace with the role of the caller', () => {
    expect(workspaceSchema.parse(WORKSPACE)).toEqual(WORKSPACE)
  })

  test('carries the link of the icon', () => {
    const iconUrl = 'http://localhost:8333/atrium/workspaces/w/a'

    expect(workspaceSchema.parse({ ...WORKSPACE, iconUrl }).iconUrl).toBe(iconUrl)
  })

  test('rejects a workspace without the field of the icon', () => {
    const workspace = { ...WORKSPACE, iconUrl: undefined }

    expect(workspaceSchema.safeParse(workspace).success).toBe(false)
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

describe('workspaceParamsSchema', () => {
  test('accepts a slug', () => {
    expect(workspaceParamsSchema.parse({ slug: 'my-team' })).toEqual({
      slug: 'my-team',
    })
  })

  test.each([['My Team'], ['ab'], ['-team']])('rejects the slug %s', (slug) => {
    expect(workspaceParamsSchema.safeParse({ slug }).success).toBe(false)
  })

  test('rejects a missing slug', () => {
    expect(workspaceParamsSchema.safeParse({}).success).toBe(false)
  })
})

const RESPONSE_WORKSPACE = {
  iconUrl: null,
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Team',
  slug: 'team',
  role: 'owner',
  createdAt: '2026-12-05T10:00:00.000Z',
}

describe('workspaceResponseSchema', () => {
  test('accepts the created workspace', () => {
    const response = { workspace: RESPONSE_WORKSPACE }

    expect(workspaceResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects an answer without the workspace', () => {
    expect(workspaceResponseSchema.safeParse({}).success).toBe(false)
  })
})

const LIST_WORKSPACE = {
  iconUrl: null,
  id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
  name: 'Team',
  slug: 'team',
  role: 'member',
  createdAt: '2026-12-05T10:00:00.000Z',
}

describe('workspacesResponseSchema', () => {
  test('accepts a list of workspaces', () => {
    const response = { workspaces: [LIST_WORKSPACE], lastWorkspaceSlug: 'team' }

    expect(workspacesResponseSchema.parse(response)).toEqual(response)
  })

  test('accepts an empty list and no last workspace', () => {
    const response = { workspaces: [], lastWorkspaceSlug: null }

    expect(workspacesResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects a response without the last workspace', () => {
    expect(workspacesResponseSchema.safeParse({ workspaces: [] }).success).toBe(
      false,
    )
  })

  test('rejects a last workspace that is not a slug', () => {
    const response = { workspaces: [], lastWorkspaceSlug: 'Not A Slug' }

    expect(workspacesResponseSchema.safeParse(response).success).toBe(false)
  })
})

describe('createWorkspaceRequestSchema', () => {
  test('accepts a name alone', () => {
    expect(createWorkspaceRequestSchema.parse({ name: 'Мій простір' })).toEqual({
      name: 'Мій простір',
    })
  })

  test('accepts a name with a slug', () => {
    const request = { name: 'Team', slug: 'my-team' }

    expect(createWorkspaceRequestSchema.parse(request)).toEqual(request)
  })

  test('trims the name', () => {
    const parsed = createWorkspaceRequestSchema.parse({ name: '  Team  ' })

    expect(parsed.name).toBe('Team')
  })

  test.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['over 100 characters', 'n'.repeat(101)],
  ])('rejects a name that is %s', (_label, name) => {
    expect(createWorkspaceRequestSchema.safeParse({ name }).success).toBe(false)
  })

  test('accepts a name of 100 characters', () => {
    const request = { name: 'n'.repeat(100) }

    expect(createWorkspaceRequestSchema.safeParse(request).success).toBe(true)
  })

  test('rejects a request without a name', () => {
    expect(createWorkspaceRequestSchema.safeParse({}).success).toBe(false)
  })

  test('rejects a slug that breaks the format', () => {
    const request = { name: 'Team', slug: 'My Team' }

    expect(createWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createWorkspaceRequestSchema.parse({
      name: 'Team',
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      role: 'owner',
    })

    expect(Object.keys(parsed)).toEqual(['name'])
  })
})

describe('updateWorkspaceRequestSchema', () => {
  test('accepts a name alone', () => {
    expect(updateWorkspaceRequestSchema.parse({ name: 'Team' })).toEqual({
      name: 'Team',
    })
  })

  test('accepts a slug alone', () => {
    expect(updateWorkspaceRequestSchema.parse({ slug: 'my-team' })).toEqual({
      slug: 'my-team',
    })
  })

  test('accepts a name with a slug', () => {
    const request = { name: 'Team', slug: 'my-team' }

    expect(updateWorkspaceRequestSchema.parse(request)).toEqual(request)
  })

  test('trims the name', () => {
    expect(updateWorkspaceRequestSchema.parse({ name: '  Team  ' }).name).toBe(
      'Team',
    )
  })

  test('rejects an empty request', () => {
    expect(updateWorkspaceRequestSchema.safeParse({}).success).toBe(false)
  })

  test.each([
    ['an empty name', { name: '' }],
    ['a name over 100 characters', { name: 'n'.repeat(101) }],
    ['a slug that breaks the format', { slug: 'My Team' }],
    ['a slug of 2 characters', { slug: 'ab' }],
  ])('rejects %s', (_label, request) => {
    expect(updateWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = updateWorkspaceRequestSchema.parse({
      name: 'Team',
      id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
      role: 'owner',
    })

    expect(Object.keys(parsed)).toEqual(['name'])
  })
})

describe('deleteWorkspaceRequestSchema', () => {
  test('accepts the confirmation name', () => {
    expect(deleteWorkspaceRequestSchema.parse({ name: 'Team' })).toEqual({
      name: 'Team',
    })
  })

  test('trims the name', () => {
    expect(deleteWorkspaceRequestSchema.parse({ name: '  Team  ' }).name).toBe(
      'Team',
    )
  })

  test.each([
    ['empty', { name: '' }],
    ['missing', {}],
    ['of the wrong type', { name: 1 }],
    ['over 100 characters', { name: 'n'.repeat(101) }],
  ])('rejects a name that is %s', (_label, request) => {
    expect(deleteWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = deleteWorkspaceRequestSchema.parse({ name: 'Team', id: 'x' })

    expect(Object.keys(parsed)).toEqual(['name'])
  })
})

const USER_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

describe('transferWorkspaceRequestSchema', () => {
  test('accepts the id of the new owner', () => {
    expect(transferWorkspaceRequestSchema.parse({ userId: USER_ID })).toEqual({
      userId: USER_ID,
    })
  })

  test.each([
    ['not a uuid', { userId: '123' }],
    ['empty', { userId: '' }],
    ['missing', {}],
    ['of the wrong type', { userId: 1 }],
  ])('rejects a user id that is %s', (_label, request) => {
    expect(transferWorkspaceRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = transferWorkspaceRequestSchema.parse({
      userId: USER_ID,
      role: 'owner',
    })

    expect(Object.keys(parsed)).toEqual(['userId'])
  })
})
