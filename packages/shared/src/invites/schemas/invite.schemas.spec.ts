import { describe, expect, test } from 'vitest'
import { INVITE_TOKEN_MAX_LENGTH } from '../constants'
import {
  acceptInviteResponseSchema,
  createInviteRequestSchema,
  createInviteResponseSchema,
  inviteParamsSchema,
  invitePreviewResponseSchema,
  inviteSchema,
  inviteTokenParamsSchema,
  invitesResponseSchema,
} from './invite.schemas'

const INVITE = {
  id: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  role: 'member',
  expiresAt: '2026-12-12T10:00:00.000Z',
  maxUses: 1,
  usedCount: 0,
  createdAt: '2026-12-05T10:00:00.000Z',
  createdBy: {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    name: 'Ada Lovelace',
    avatarUrl: null,
  },
}

describe('inviteSchema', () => {
  test('accepts an invite', () => expect(inviteSchema.parse(INVITE)).toEqual(INVITE))

  test('accepts unlimited uses', () => {
    expect(inviteSchema.parse({ ...INVITE, maxUses: null }).maxUses).toBeNull()
  })

  test.each([
    ['owner as the role', { role: 'owner' }],
    ['an id that is not a uuid', { id: 'one' }],
    ['a date that is not ISO', { expiresAt: 'tomorrow' }],
    ['a negative count', { usedCount: -1 }],
    ['a fractional count', { usedCount: 0.5 }],
    ['zero allowed uses', { maxUses: 0 }],
  ])('rejects %s', (_label, change) => {
    expect(inviteSchema.safeParse({ ...INVITE, ...change }).success).toBe(false)
  })

  test('keeps only the public fields', () => {
    const parsed = inviteSchema.parse({
      ...INVITE,
      tokenHash: 'secret',
      token: 'secret',
      revokedAt: null,
    })

    expect(Object.keys(parsed).sort()).toEqual([
      'createdAt',
      'createdBy',
      'expiresAt',
      'id',
      'maxUses',
      'role',
      'usedCount',
    ])
  })
})

const ID = 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12'

describe('inviteParamsSchema', () => {
  test('accepts a uuid', () => {
    expect(inviteParamsSchema.parse({ id: ID })).toEqual({ id: ID })
  })

  test.each([['me'], ['123'], [''], ['a1d6bd39-0b1f-4f5c-8a23']])(
    'rejects the id %j',
    (id) => expect(inviteParamsSchema.safeParse({ id }).success).toBe(false),
  )

  test('rejects a missing id', () => {
    expect(inviteParamsSchema.safeParse({}).success).toBe(false)
  })
})

describe('inviteTokenParamsSchema', () => {
  test('accepts a token', () => {
    const token = 'k3Yq_9-Zx0aB'

    expect(inviteTokenParamsSchema.parse({ token })).toEqual({ token })
  })

  test('accepts a token of the longest length', () => {
    const token = 'a'.repeat(INVITE_TOKEN_MAX_LENGTH)

    expect(inviteTokenParamsSchema.safeParse({ token }).success).toBe(true)
  })

  test.each([
    ['an empty token', { token: '' }],
    ['a token that is too long', { token: 'a'.repeat(INVITE_TOKEN_MAX_LENGTH + 1) }],
    ['a missing token', {}],
  ])('rejects %s', (_label, params) => {
    expect(inviteTokenParamsSchema.safeParse(params).success).toBe(false)
  })
})

describe('invitePreviewResponseSchema', () => {
  test('accepts the workspace name and the role', () => {
    const response = { workspaceName: 'Мій простір', role: 'guest' }

    expect(invitePreviewResponseSchema.parse(response)).toEqual(response)
  })

  test('accepts the slug of the workspace of a member', () => {
    const response = { workspaceName: 'Team', role: 'member', workspaceSlug: 'team' }

    expect(invitePreviewResponseSchema.parse(response)).toEqual(response)
  })

  test('rejects a slug that is not a slug', () => {
    const response = {
      workspaceName: 'Team',
      role: 'member',
      workspaceSlug: 'No Slug',
    }

    expect(invitePreviewResponseSchema.safeParse(response).success).toBe(false)
  })

  test('drops what is not part of the preview', () => {
    const response = { workspaceName: 'Team', role: 'member', slug: 'team' }

    expect(invitePreviewResponseSchema.parse(response)).toEqual({
      workspaceName: 'Team',
      role: 'member',
    })
  })

  test.each([
    ['owner as the role', { workspaceName: 'Team', role: 'owner' }],
    ['a missing name', { role: 'member' }],
    ['a missing role', { workspaceName: 'Team' }],
  ])('rejects %s', (_label, response) => {
    expect(invitePreviewResponseSchema.safeParse(response).success).toBe(false)
  })
})

describe('createInviteRequestSchema', () => {
  test('defaults to seven days and one use', () => {
    expect(createInviteRequestSchema.parse({ role: 'member' })).toEqual({
      role: 'member',
      expiresInDays: 7,
      maxUses: 1,
    })
  })

  test.each(['admin', 'member', 'guest'])('accepts the role %s', (role) => {
    expect(createInviteRequestSchema.parse({ role }).role).toBe(role)
  })

  test.each([1, 7, 30])('accepts %i days', (expiresInDays) => {
    const parsed = createInviteRequestSchema.parse({ role: 'guest', expiresInDays })

    expect(parsed.expiresInDays).toBe(expiresInDays)
  })

  test.each([1, null])('accepts maxUses %s', (maxUses) => {
    const parsed = createInviteRequestSchema.parse({ role: 'guest', maxUses })

    expect(parsed.maxUses).toBe(maxUses)
  })

  test.each([
    ['owner', { role: 'owner' }],
    ['an unknown role', { role: 'boss' }],
    ['a missing role', {}],
    ['two days', { role: 'member', expiresInDays: 2 }],
    ['zero days', { role: 'member', expiresInDays: 0 }],
    ['days as a string', { role: 'member', expiresInDays: '7' }],
    ['five uses', { role: 'member', maxUses: 5 }],
    ['zero uses', { role: 'member', maxUses: 0 }],
    ['negative uses', { role: 'member', maxUses: -1 }],
  ])('rejects %s', (_label, request) => {
    expect(createInviteRequestSchema.safeParse(request).success).toBe(false)
  })

  test('drops the fields a client may not send', () => {
    const parsed = createInviteRequestSchema.parse({
      role: 'member',
      usedCount: 9,
      tokenHash: 'abc',
      workspaceId: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    })

    expect(Object.keys(parsed).sort()).toEqual(['expiresInDays', 'maxUses', 'role'])
  })
})

const LIMITLESS_INVITE = {
  id: 'a1d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d12',
  role: 'guest',
  expiresAt: '2026-12-12T10:00:00.000Z',
  maxUses: null,
  usedCount: 2,
  createdAt: '2026-12-05T10:00:00.000Z',
  createdBy: {
    id: 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11',
    name: 'Ada Lovelace',
    avatarUrl: null,
  },
}

describe('invitesResponseSchema', () => {
  test('accepts a list and an empty list', () => {
    const meta = { total: 1, page: 1, pageSize: 50 }

    expect(
      invitesResponseSchema.parse({ invites: [LIMITLESS_INVITE], ...meta }),
    ).toEqual({ invites: [LIMITLESS_INVITE], ...meta })
    expect(invitesResponseSchema.parse({ invites: [], ...meta }).invites).toEqual([])
  })

  test('rejects an invite that fails its schema', () => {
    const result = invitesResponseSchema.safeParse({
      invites: [{ ...LIMITLESS_INVITE, role: 'owner' }],
      total: 1,
      page: 1,
      pageSize: 50,
    })

    expect(result.success).toBe(false)
  })

  test('rejects an answer without the numbers of the page', () => {
    expect(invitesResponseSchema.safeParse({ invites: [] }).success).toBe(false)
  })
})

describe('createInviteResponseSchema', () => {
  test('accepts an invite with its token', () => {
    expect(
      createInviteResponseSchema.parse({ invite: LIMITLESS_INVITE, token: 'abc' }),
    ).toEqual({ invite: LIMITLESS_INVITE, token: 'abc' })
  })

  test.each([
    ['a missing token', { invite: LIMITLESS_INVITE }],
    ['an empty token', { invite: LIMITLESS_INVITE, token: '' }],
    ['a missing invite', { token: 'abc' }],
  ])('rejects %s', (_label, response) => {
    expect(createInviteResponseSchema.safeParse(response).success).toBe(false)
  })
})

describe('acceptInviteResponseSchema', () => {
  test('accepts the slug of the workspace', () => {
    const response = { workspaceSlug: 'my-team' }

    expect(acceptInviteResponseSchema.parse(response)).toEqual(response)
  })

  test.each([
    ['a slug of a wrong format', { workspaceSlug: 'My Team' }],
    ['a missing slug', {}],
  ])('rejects %s', (_label, response) => {
    expect(acceptInviteResponseSchema.safeParse(response).success).toBe(false)
  })
})
