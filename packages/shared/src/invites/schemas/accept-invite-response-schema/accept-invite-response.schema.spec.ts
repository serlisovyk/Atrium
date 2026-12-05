import { describe, expect, test } from 'vitest'
import { acceptInviteResponseSchema } from './accept-invite-response.schema'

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
