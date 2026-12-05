import { describe, expect, test } from 'vitest'
import { workspaceParamsSchema } from './workspace-params.schema'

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
