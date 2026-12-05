import { describe, expect, test } from 'vitest'
import { invitePreviewResponseSchema } from './invite-preview-response.schema'

describe('invitePreviewResponseSchema', () => {
  test('accepts the workspace name and the role', () => {
    const response = { workspaceName: 'Мій простір', role: 'guest' }

    expect(invitePreviewResponseSchema.parse(response)).toEqual(response)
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
